import { useMutation } from '@tanstack/react-query';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Controller, useFieldArray, useForm } from 'react-hook-form';

import { AttachInvoiceSheet } from '@/components/attach-invoice-sheet';
import { InvoiceSlots } from '@/components/invoice-slots';
import { ServiceItemModal, emptyServiceItem, type ServiceItemForm } from '@/components/service-item-modal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppButton } from '@/components/ui/app-button';
import { AppTextField } from '@/components/ui/app-text-field';
import { completeService, createService, createServiceInvoice } from '@/features/service-records';
import { invalidateAfterService, useService } from '@/lib/hooks/use-services';
import type { InvoiceAttachment, ServiceKind } from '@/lib/types';

const MAX_INVOICES = 2;

type AddServiceFormValues = {
  mileage: string;
  laborCost: string;
  repair: string;
  items: ServiceItemForm[];
};

type DraftInvoice = InvoiceAttachment & { id: string; url: string };

function moneyText(value: string) {
  const cleaned = value.replace(/[^\d.]/g, '');
  const [whole, ...fraction] = cleaned.split('.');
  if (fraction.length === 0) return whole;
  return `${whole}.${fraction.join('').slice(0, 2)}`;
}

function serviceTitle(kind: ServiceKind, mileage: string, repair: string) {
  const mileageNumber = Number(mileage);
  if (!Number.isInteger(mileageNumber) || mileageNumber < 0) return null;
  const formatted = new Intl.NumberFormat('en-US').format(mileageNumber);
  if (kind === 'maintenance') return `Service at ${formatted} km`;
  return repair.trim() ? `Repair ${repair.trim()}` : null;
}

async function uploadInvoices(carId: string, serviceId: string, invoices: InvoiceAttachment[]) {
  try {
    for (const invoice of invoices) {
      await createServiceInvoice(carId, serviceId, {
          uri: invoice.uri,
          name: invoice.name,
          mimeType: invoice.mimeType ?? 'image/jpeg',
      });
    }
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : 'Could not upload photos';
  }
}

export default function AddServiceScreen() {
  const params = useLocalSearchParams<{ id: string; kind?: string; planId?: string }>();
  const carId = Array.isArray(params.id) ? params.id[0] : params.id;
  const kindParam = Array.isArray(params.kind) ? params.kind[0] : params.kind;
  const planId = (Array.isArray(params.planId) ? params.planId[0] : params.planId) || undefined;
  const kind: ServiceKind = kindParam === 'repair' && !planId ? 'repair' : 'maintenance';
  const { data: planData, error: planError } = useService(carId, planId);
  const plan = planData?.service;
  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<AddServiceFormValues>({
    mode: 'onChange',
    defaultValues: {
      mileage: '',
      laborCost: '',
      repair: '',
      items: [],
    },
  });
  const { fields, append, remove, update } = useFieldArray({ control, name: 'items' });
  const mileage = watch('mileage');
  const repair = watch('repair');
  const items = watch('items');
  const preview = planId ? null : serviceTitle(kind, mileage, repair);
  const [editor, setEditor] = useState<{ index: number | null; item: ServiceItemForm } | null>(null);
  const [itemsError, setItemsError] = useState<string | null>(null);
  const [invoices, setInvoices] = useState<DraftInvoice[]>([]);
  const [attachSheetVisible, setAttachSheetVisible] = useState(false);

  const saveService = useMutation({
    mutationFn: async (values: AddServiceFormValues) => {
      const completion = {
        mileage: Number(values.mileage),
        laborCost: Number(values.laborCost),
        items: values.items.map((item) => ({
          name: item.name.trim(),
          quantity: Number(item.quantity),
          price: Number(item.price),
        })),
      };
      const { service } = planId
        ? await completeService(carId!, planId, completion)
        : await createService(carId!, {
            ...completion,
            kind,
            ...(kind === 'repair' ? { repair: values.repair.trim() } : {}),
          });
      const uploadError = await uploadInvoices(carId!, service.id, invoices);
      return { serviceId: service.id, uploadError };
    },
    onSuccess: ({ serviceId, uploadError }) => {
      invalidateAfterService(carId!);
      if (uploadError && planId) {
        router.back();
        Alert.alert('Photos were not uploaded', `The record is saved. ${uploadError}`);
        return;
      }
      if (uploadError) {
        // The record already exists, so continue on its page instead of allowing a duplicate save.
        router.replace(`/(tabs)/main/current-car/${carId}/service-record/${serviceId}`);
        Alert.alert('Photos were not uploaded', `The record is saved. ${uploadError}`);
        return;
      }
      router.back();
    },
  });

  const onSave = (values: AddServiceFormValues) => {
    if (!carId) return;
    if (values.items.length === 0) {
      setItemsError('Add at least one item');
      return;
    }
    setItemsError(null);
    saveService.mutate(values);
  };

  const openNewItem = () => {
    setEditor({ index: null, item: emptyServiceItem() });
  };

  const openItem = (index: number) => {
    const item = items[index];
    if (!item) return;
    setEditor({ index, item: { ...item } });
  };

  const confirmItem = (item: ServiceItemForm) => {
    if (!editor) return;
    if (editor.index == null) append(item);
    else update(editor.index, item);
    setItemsError(null);
    setEditor(null);
  };

  const addInvoices = (files: InvoiceAttachment[]) => {
    const pickedAt = Date.now();
    const added = files.map((file, index) => ({ ...file, id: `${pickedAt}-${index}`, url: file.uri }));
    setInvoices((current) => [...current, ...added].slice(0, MAX_INVOICES));
  };

  const confirmRemoveInvoice = (invoice: DraftInvoice) => {
    if (saveService.isPending) return;
    Alert.alert('Remove photo', 'Remove this photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => setInvoices((current) => current.filter((item) => item.id !== invoice.id)),
      },
    ]);
  };

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen
        options={{ title: planId ? 'Complete service' : kind === 'repair' ? 'New repair' : 'New service' }}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {plan ? <ThemedText type="subtitle">{plan.title}</ThemedText> : null}
        {planError ? <ThemedText style={styles.errorText}>{planError.message}</ThemedText> : null}
        <Controller
          control={control}
          name="mileage"
          rules={{
            required: 'Mileage is required',
            validate: (value) => {
              const mileageNumber = Number(value);
              if (!Number.isInteger(mileageNumber) || mileageNumber < 0) {
                return 'Mileage must be a whole number from 0';
              }
              return true;
            },
          }}
          render={({ field: { onChange, onBlur, value } }) => (
            <AppTextField
              label="Mileage"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              keyboardType="number-pad"
              error={!!errors.mileage}
            />
          )}
        />
        {errors.mileage ? <ThemedText style={styles.errorText}>{errors.mileage.message}</ThemedText> : null}

        <Controller
          control={control}
          name="laborCost"
          rules={{
            required: 'Labor cost is required',
            validate: (value) => (/^\d+(\.\d{1,2})?$/.test(value) ? true : 'Enter a labor cost'),
          }}
          render={({ field: { onChange, onBlur, value } }) => (
            <AppTextField
              label="Labor cost"
              value={value}
              onChangeText={(next) => onChange(moneyText(next))}
              onBlur={onBlur}
              keyboardType="decimal-pad"
              error={!!errors.laborCost}
            />
          )}
        />
        {errors.laborCost ? <ThemedText style={styles.errorText}>{errors.laborCost.message}</ThemedText> : null}

        {kind === 'repair' ? (
          <>
            <Controller
              control={control}
              name="repair"
              rules={{
                required: 'Describe what was repaired',
                minLength: { value: 2, message: 'Describe what was repaired' },
              }}
              render={({ field: { onChange, onBlur, value } }) => (
                <AppTextField
                  label="What was repaired"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={!!errors.repair}
                />
              )}
            />
            {errors.repair ? <ThemedText style={styles.errorText}>{errors.repair.message}</ThemedText> : null}
          </>
        ) : null}

        {fields.length === 0 ? <ThemedText style={styles.preview}>No items yet.</ThemedText> : null}
        {fields.map((field, index) => {
          const item = items[index];
          if (!item) return null;
          return (
            <View key={field.id} style={styles.itemRow}>
              <Pressable onPress={() => openItem(index)} style={styles.itemCard}>
                <ThemedText type="defaultSemiBold">{item.name}</ThemedText>
                <ThemedText style={styles.preview}>
                  {item.quantity} × {item.price}
                </ThemedText>
              </Pressable>
              <AppButton variant="text" textColor="#d32f2f" onPress={() => remove(index)}>
                Remove
              </AppButton>
            </View>
          );
        })}

        <AppButton variant="secondary" onPress={openNewItem}>
          Add
        </AppButton>

        <View style={styles.invoices}>
          <ThemedText style={styles.preview}>Photos</ThemedText>
          <InvoiceSlots
            invoices={invoices}
            maxCount={MAX_INVOICES}
            disabled={saveService.isPending}
            onAdd={() => setAttachSheetVisible(true)}
            onOpen={confirmRemoveInvoice}
          />
        </View>

        {preview ? <ThemedText style={styles.preview}>{preview}</ThemedText> : null}
        {saveService.error ? <ThemedText style={styles.errorText}>{saveService.error.message}</ThemedText> : null}

        {itemsError ? <ThemedText style={styles.errorText}>{itemsError}</ThemedText> : null}

        <AppButton
          onPress={handleSubmit(onSave)}
          loading={saveService.isPending}
          disabled={saveService.isPending}>
          Save
        </AppButton>
      </ScrollView>

      <AttachInvoiceSheet
        visible={attachSheetVisible}
        remaining={MAX_INVOICES - invoices.length}
        onDismiss={() => setAttachSheetVisible(false)}
        onAttachment={addInvoices}
      />

      <ServiceItemModal
        key={editor == null ? 'closed' : String(editor.index ?? 'new')}
        item={editor?.item ?? null}
        title={editor?.index == null ? 'New item' : 'Item'}
        onCancel={() => setEditor(null)}
        onConfirm={confirmItem}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 24,
    gap: 12,
    paddingBottom: 40,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  itemCard: {
    flex: 1,
    gap: 4,
    padding: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(127, 127, 127, 0.4)',
  },
  invoices: {
    gap: 8,
    marginTop: 4,
  },
  preview: {
    opacity: 0.75,
  },
  errorText: {
    color: '#d32f2f',
    marginTop: -6,
  },
});
