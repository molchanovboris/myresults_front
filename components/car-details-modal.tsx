import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppButton } from '@/components/ui/app-button';
import { AppTextField } from '@/components/ui/app-text-field';

export type CarDetailsDraft = {
  color: string;
  mileage: string;
};

type CarDetailsModalProps = {
  draft: CarDetailsDraft | null;
  minMileage: number | null;
  pending?: boolean;
  errorMessage?: string | null;
  onCancel: () => void;
  onConfirm: (draft: CarDetailsDraft) => void;
};

function draftErrors(draft: CarDetailsDraft, minMileage: number | null) {
  const next: { mileage?: string } = {};
  if (!/^\d+$/.test(draft.mileage.trim())) {
    next.mileage = 'Mileage must be a whole number';
  } else if (minMileage != null && Number(draft.mileage) < minMileage) {
    next.mileage = `Mileage cannot be less than ${minMileage}`;
  }
  return next;
}

function digitsOnly(value: string) {
  return value.replace(/\D/g, '');
}

export function CarDetailsModal({
  draft,
  minMileage,
  pending = false,
  errorMessage,
  onCancel,
  onConfirm,
}: CarDetailsModalProps) {
  const insets = useSafeAreaInsets();
  const colorRef = useRef<{ focus: () => void } | null>(null);
  const [value, setValue] = useState<CarDetailsDraft>(draft ?? { color: '', mileage: '' });
  const [errors, setErrors] = useState<ReturnType<typeof draftErrors>>({});

  const close = () => {
    if (pending) return;
    onCancel();
  };

  const confirm = () => {
    if (pending) return;
    const nextErrors = draftErrors(value, minMileage);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onConfirm({ color: value.color.trim(), mileage: value.mileage.trim() });
  };

  return (
    <Modal
      visible={draft != null}
      animationType="slide"
      transparent
      presentationStyle="overFullScreen"
      statusBarTranslucent
      onShow={() => colorRef.current?.focus()}
      onRequestClose={close}>
      <View style={[styles.backdrop, { paddingTop: insets.top + 56 }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close" />
        <ThemedView style={styles.sheet}>
          <KeyboardAvoidingView style={styles.popup} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[styles.popupContent, { paddingBottom: insets.bottom + 20 }]}>
              <ThemedText type="subtitle">Edit</ThemedText>
              <AppTextField
                ref={colorRef}
                label="Color"
                value={value.color}
                onChangeText={(color) => setValue((current) => ({ ...current, color }))}
                autoCapitalize="words"
              />
              <AppTextField
                label="Mileage"
                value={value.mileage}
                onChangeText={(mileage) => setValue((current) => ({ ...current, mileage: digitsOnly(mileage) }))}
                keyboardType="number-pad"
                error={!!errors.mileage}
              />
              {errors.mileage ? <ThemedText style={styles.errorText}>{errors.mileage}</ThemedText> : null}
              {errorMessage ? <ThemedText style={styles.errorText}>{errorMessage}</ThemedText> : null}
              <AppButton onPress={confirm} loading={pending} disabled={pending}>
                Save
              </AppButton>
              <AppButton variant="secondary" onPress={close} disabled={pending}>
                Cancel
              </AppButton>
            </ScrollView>
          </KeyboardAvoidingView>
        </ThemedView>
      </View>
    </Modal>
  );
}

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
  errorText: {
    color: '#d32f2f',
    marginTop: -6,
  },
});
