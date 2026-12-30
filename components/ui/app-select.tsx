import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppTextField } from '@/components/ui/app-text-field';
import { colors } from '@/constants/colors';

type Option<T extends string> = {
  value: T;
  label: string;
};

type AppSelectProps<T extends string> = {
  label: string;
  value: T | '';
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  error?: boolean;
};

export function AppSelect<T extends string>({ label, value, options, onChange, error }: AppSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  const choose = (next: T) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={label}>
        <View pointerEvents="none">
          <AppTextField label={label} value={selected?.label ?? ''} editable={false} error={error} />
        </View>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel="Close" />
          <View style={styles.sheet}>
            <ThemedText type="subtitle">{label}</ThemedText>
            {options.map((option) => {
              const active = option.value === value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => choose(option.value)}
                  style={[styles.option, active ? styles.optionActive : null]}>
                  <ThemedText>{option.label}</ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  sheet: {
    borderRadius: colors.radius,
    backgroundColor: colors.background,
    padding: 16,
    gap: 8,
  },
  option: {
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  optionActive: {
    backgroundColor: colors.cardBackground,
    experimental_backgroundImage: colors.cardGradient,
  },
});
