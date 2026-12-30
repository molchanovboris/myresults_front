import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { colors } from '@/constants/colors';

type SpecProps = {
  icon: number;
  label?: string;
  value: string | number | null;
  style?: StyleProp<ViewStyle>;
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 20,
    backgroundColor: colors.cardBackground,
    experimental_backgroundImage: colors.cardGradient,
  },
  icon: {
    width: 28,
    height: 28,
  },
  value: {
    fontSize: 10,
    textAlign: 'center',
  },
});

export function Spec({ icon, label, value, style }: SpecProps) {
  const displayValue = value ?? '—';

  return (
    <View
      style={[styles.container, style]}
      accessible
      accessibilityLabel={label ? `${label}: ${displayValue}` : String(displayValue)}>
      <Image source={icon} style={styles.icon} tintColor="#FFFFFF" contentFit="contain" />
      <ThemedText type="subtitle" style={styles.value}>
        {displayValue}
      </ThemedText>
    </View>
  );
}
