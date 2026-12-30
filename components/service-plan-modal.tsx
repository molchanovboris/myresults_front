import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppButton } from '@/components/ui/app-button';
import { AppTextArea } from '@/components/ui/app-text-area';
import { AppTextField } from '@/components/ui/app-text-field';
import { createServicePlan, deleteService, updateServicePlan } from '@/features/service-records';
import { invalidateAfterService, invalidateServices } from '@/lib/hooks/use-services';
import {
  formatMileage,
  MAX_PLAN_MILEAGE,
  MAX_PLAN_NOTES_LENGTH,
  MAX_PLAN_TITLE_LENGTH,
  type ServicePlanValues,
} from '@/lib/service-plan';
import type { UpdateServicePlanInput } from '@/lib/types';

/** With `planId` the form edits an existing plan, otherwise it creates a new one. */
export type ServicePlanEditor = {
  planId?: string;
  initial?: Partial<ServicePlanValues>;
};

type ServicePlanDraft = {
  title: string;
  mileage: string;
  notes: string;
};

type ServicePlanErrors = {
  title?: string;
  mileage?: string;
};

type ServicePlanModalProps = {
  carId: string;
  editor: ServicePlanEditor;
  minMileage: number | null;
  onClose: () => void;
  onSaved?: () => void;
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  sheet: {
    flex: 1,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: 'hidden',
  },
  popup: {
    flex: 1,
    width: '100%',
  },
  popupContent: {
    flexGrow: 1,
    paddingTop: 20,
    paddingHorizontal: 24,
    gap: 12,
  },
  hint: {
    opacity: 0.7,
    marginTop: -6,
  },
  errorText: {
    color: '#d32f2f',
    marginTop: -6,
  },
});

function toDraft(initial: Partial<ServicePlanValues> = {}): ServicePlanDraft {
  return {
    title: initial.title ?? '',
    mileage: initial.recommendedMileage != null ? String(initial.recommendedMileage) : '',
    notes: initial.notes ?? '',
  };
}

function toValues(draft: ServicePlanDraft): ServicePlanValues {
  return {
    title: draft.title.trim(),
    recommendedMileage: Number(draft.mileage),
    notes: draft.notes.trim() || null,
  };
}

function mileageError(mileage: string, minMileage: number | null) {
  if (!/^\d+$/.test(mileage)) return 'Mileage must be a whole number';
  const value = Number(mileage);
  if (value > MAX_PLAN_MILEAGE) return `Mileage cannot be more than ${formatMileage(MAX_PLAN_MILEAGE)}`;
  if (minMileage == null) return 'Set the current mileage of the car first';
  if (value < minMileage) return `Mileage cannot be less than ${formatMileage(minMileage)}`;
  return undefined;
}

function draftErrors(draft: ServicePlanDraft, minMileage: number | null, savedMileage: number | undefined) {
  const errors: ServicePlanErrors = {};
  if (!draft.title.trim()) errors.title = 'Title is required';

  // An overdue plan keeps its mileage until the user changes it.
  const unchanged = savedMileage != null && draft.mileage !== '' && Number(draft.mileage) === savedMileage;
  const error = unchanged ? undefined : mileageError(draft.mileage, minMileage);
  if (error) errors.mileage = error;
  return errors;
}

function changedFields(values: ServicePlanValues, initial: Partial<ServicePlanValues> = {}) {
  const changes: UpdateServicePlanInput = {};
  if (values.title !== initial.title) changes.title = values.title;
  if (values.recommendedMileage !== initial.recommendedMileage) {
    changes.recommendedMileage = values.recommendedMileage;
  }
  if (values.notes !== (initial.notes ?? null)) changes.notes = values.notes;
  return changes;
}

/** Mount it only while the form is open: the draft is taken from `editor` once. */
export function ServicePlanModal({ carId, editor, minMileage, onClose, onSaved }: ServicePlanModalProps) {
  const insets = useSafeAreaInsets();
  const titleRef = useRef<{ focus: () => void } | null>(null);
  const [draft, setDraft] = useState(() => toDraft(editor.initial));
  const [errors, setErrors] = useState<ServicePlanErrors>({});
  const { planId, initial } = editor;

  const finish = async () => {
    await invalidateServices(carId);
    onSaved?.();
    onClose();
  };

  const save = useMutation({
    mutationFn: async (values: ServicePlanValues) => {
      if (!planId) {
        await createServicePlan(carId, values);
        return;
      }
      const changes = changedFields(values, initial);
      if (Object.keys(changes).length > 0) await updateServicePlan(carId, planId, changes);
    },
    onSuccess: finish,
    // The server may know a newer mileage than the one cached here.
    onError: () => {
      invalidateAfterService(carId);
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteService(carId, id),
    onSuccess: finish,
  });

  const pending = save.isPending || remove.isPending;
  const requestError = save.error ?? remove.error;

  const close = () => {
    if (pending) return;
    onClose();
  };

  const confirm = () => {
    if (pending) return;
    const nextErrors = draftErrors(draft, minMileage, planId ? initial?.recommendedMileage : undefined);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    remove.reset();
    save.mutate(toValues(draft));
  };

  const confirmDelete = (id: string) => {
    Alert.alert('Delete plan', `Delete ${initial?.title ?? 'this plan'}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          save.reset();
          remove.mutate(id);
        },
      },
    ]);
  };

  return (
    <Modal
      visible
      animationType="slide"
      transparent
      presentationStyle="overFullScreen"
      statusBarTranslucent
      onShow={() => {
        if (!initial?.title) titleRef.current?.focus();
      }}
      onRequestClose={close}>
      <View style={[styles.backdrop, { paddingTop: insets.top + 56 }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close" />
        <ThemedView style={styles.sheet}>
          <KeyboardAvoidingView style={styles.popup} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[styles.popupContent, { paddingBottom: insets.bottom + 20 }]}>
              <ThemedText type="subtitle">{planId ? 'Edit plan' : 'New plan'}</ThemedText>
              <AppTextArea
                ref={titleRef}
                label="What to do"
                value={draft.title}
                onChangeText={(title) => setDraft((current) => ({ ...current, title }))}
                maxLength={MAX_PLAN_TITLE_LENGTH}
                error={!!errors.title}
              />
              {errors.title ? <ThemedText style={styles.errorText}>{errors.title}</ThemedText> : null}
              <AppTextField
                label="Planned mileage"
                value={draft.mileage}
                onChangeText={(mileage) =>
                  setDraft((current) => ({ ...current, mileage: mileage.replace(/\D/g, '').slice(0, 8) }))
                }
                keyboardType="number-pad"
                error={!!errors.mileage}
              />
              {errors.mileage ? (
                <ThemedText style={styles.errorText}>{errors.mileage}</ThemedText>
              ) : minMileage != null ? (
                <ThemedText style={styles.hint}>Current mileage: {formatMileage(minMileage)}</ThemedText>
              ) : null}
              <AppTextArea
                label="Notes"
                value={draft.notes}
                onChangeText={(notes) => setDraft((current) => ({ ...current, notes }))}
                maxLength={MAX_PLAN_NOTES_LENGTH}
              />
              {requestError ? <ThemedText style={styles.errorText}>{requestError.message}</ThemedText> : null}
              <AppButton onPress={confirm} loading={save.isPending} disabled={pending}>
                Save
              </AppButton>
              <AppButton variant="secondary" onPress={close} disabled={pending}>
                Cancel
              </AppButton>
              {planId ? (
                <AppButton
                  variant="text"
                  textColor="#d32f2f"
                  onPress={() => confirmDelete(planId)}
                  loading={remove.isPending}
                  disabled={pending}>
                  Delete
                </AppButton>
              ) : null}
            </ScrollView>
          </KeyboardAvoidingView>
        </ThemedView>
      </View>
    </Modal>
  );
}
