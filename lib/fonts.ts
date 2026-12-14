import { configureFonts } from 'react-native-paper';

export const fontFamily = {
  regular: 'PlusJakartaSans-Regular',
  medium: 'PlusJakartaSans-Medium',
  semiBold: 'PlusJakartaSans-SemiBold',
  bold: 'PlusJakartaSans-Bold',
} as const;

export const plusJakartaSans = {
  [fontFamily.regular]: require('@/assets/fonts/static/PlusJakartaSans-Regular.ttf'),
  [fontFamily.medium]: require('@/assets/fonts/static/PlusJakartaSans-Medium.ttf'),
  [fontFamily.semiBold]: require('@/assets/fonts/static/PlusJakartaSans-SemiBold.ttf'),
  [fontFamily.bold]: require('@/assets/fonts/static/PlusJakartaSans-Bold.ttf'),
};

export const navigationFonts = {
  regular: { fontFamily: fontFamily.regular, fontWeight: '400' as const },
  medium: { fontFamily: fontFamily.medium, fontWeight: '500' as const },
  bold: { fontFamily: fontFamily.bold, fontWeight: '400' as const },
  heavy: { fontFamily: fontFamily.bold, fontWeight: '400' as const },
};

export const paperFonts = configureFonts({
  config: {
    displayLarge: { fontFamily: fontFamily.regular, fontWeight: '400' },
    displayMedium: { fontFamily: fontFamily.regular, fontWeight: '400' },
    displaySmall: { fontFamily: fontFamily.regular, fontWeight: '400' },
    headlineLarge: { fontFamily: fontFamily.bold, fontWeight: '400' },
    headlineMedium: { fontFamily: fontFamily.bold, fontWeight: '400' },
    headlineSmall: { fontFamily: fontFamily.semiBold, fontWeight: '400' },
    titleLarge: { fontFamily: fontFamily.bold, fontWeight: '400' },
    titleMedium: { fontFamily: fontFamily.semiBold, fontWeight: '400' },
    titleSmall: { fontFamily: fontFamily.medium, fontWeight: '400' },
    labelLarge: { fontFamily: fontFamily.medium, fontWeight: '400' },
    labelMedium: { fontFamily: fontFamily.medium, fontWeight: '400' },
    labelSmall: { fontFamily: fontFamily.medium, fontWeight: '400' },
    bodyLarge: { fontFamily: fontFamily.regular, fontWeight: '400' },
    bodyMedium: { fontFamily: fontFamily.regular, fontWeight: '400' },
    bodySmall: { fontFamily: fontFamily.regular, fontWeight: '400' },
  },
});
