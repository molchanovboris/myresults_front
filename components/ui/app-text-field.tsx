import { forwardRef } from 'react';
import { StyleSheet } from 'react-native';
import { TextInput, type TextInputProps } from 'react-native-paper';

import { colors } from '@/constants/colors';

type FieldRef = {
  focus: () => void;
};

export const AppTextField = forwardRef<FieldRef, TextInputProps>(function AppTextField({ style, ...rest }, ref) {
  return (
    <TextInput
      ref={ref as never}
      {...rest}
      mode="outlined"
      textColor={colors.inputText}
      outlineColor={colors.buttonSecondaryBorder}
      activeOutlineColor={colors.inputText}
      dense
      outlineStyle={styles.outline}
      theme={{ roundness: colors.radius }}
      style={[styles.input, style]}
    />
  );
});

const styles = StyleSheet.create({
  input: {
    alignSelf: 'stretch',
    height: 60,
    backgroundColor: colors.inputBackground,
    fontSize: 18,
    lineHeight: 24,
    paddingHorizontal: 10,
  },
  outline: {
    borderRadius: colors.radius,
  },
});
