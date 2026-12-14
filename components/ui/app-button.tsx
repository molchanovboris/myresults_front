import { forwardRef, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { Button, type ButtonProps } from 'react-native-paper';

import { colors } from '@/constants/colors';

type AppButtonProps = Omit<ButtonProps, 'mode' | 'children'> & {
  variant?: 'primary' | 'secondary' | 'text';
  children: ReactNode;
};

export const AppButton = forwardRef<React.ComponentRef<typeof Button>, AppButtonProps>(function AppButton(
  { variant = 'primary', children, style, contentStyle, textColor, ...rest },
  ref,
) {
  const text = variant === 'text';
  const primary = variant === 'primary';
  const resolvedTextColor =
    textColor ?? (text ? colors.buttonText : primary ? colors.buttonPrimaryText : colors.buttonSecondaryText);

  return (
    <Button
      {...rest}
      ref={ref}
      mode={text ? 'text' : primary ? 'contained' : 'outlined'}
      buttonColor={text ? 'transparent' : primary ? colors.buttonPrimaryBackground : colors.buttonSecondaryBackground}
      textColor={resolvedTextColor}
      contentStyle={text ? contentStyle : [styles.content, contentStyle]}
      style={[text ? null : styles.button, !text && !primary ? styles.secondary : null, style]}>
      {children}
    </Button>
  );
});

const styles = StyleSheet.create({
  button: {
    height: 60,
    borderRadius: colors.radius,
    
  },
  content: {
    height: 60,
  },
  secondary: {
    borderWidth: 1,
    borderColor: colors.buttonSecondaryBorder,
  },
});
