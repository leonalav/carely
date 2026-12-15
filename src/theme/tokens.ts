// Design tokens from the Stitch "Carely Design System" (see design/README.md).

export const colors = {
  primary: '#005F39',
  onPrimary: '#FFFFFF',
  primaryContainer: '#157A4C',
  secondary: '#456650',
  secondaryContainer: '#C1E6CB',
  onSecondaryContainer: '#163724',
  tertiary: '#8B383E',
  tertiaryContainer: '#A94F55',
  error: '#BA1A1A',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#690005',
  success: '#157A4C',
  successContainer: '#C1FFD5',
  onSuccessContainer: '#003920',
  warning: '#B45309',
  warningContainer: '#FEF3C7',
  onWarningContainer: '#78350F',
  surface: '#F6FBF4',
  surfaceLowest: '#FFFFFF',
  surfaceLow: '#F0F5EE',
  surfaceContainer: '#EBEFE9',
  surfaceHigh: '#E5E9E3',
  surfaceHighest: '#DFE4DD',
  onSurface: '#181D19',
  onSurfaceVariant: '#3F4941',
  outline: '#6F7A71',
  outlineVariant: '#BEC9BF',
  inversePrimary: '#7ED9A2',
  scrim: 'rgba(24, 29, 25, 0.5)',
} as const;

export const radius = { sm: 6, base: 10, md: 12, lg: 16, xl: 24, full: 9999 } as const;

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, page: 20, section: 28 } as const;

export const fonts = {
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semibold: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
  mono: 'DMMono_500Medium',
} as const;

export const type = {
  displayLg: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 36, letterSpacing: -0.25 },
  headlineLg: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 32, letterSpacing: -0.25 },
  headlineMd: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.15 },
  titleLg: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26 },
  titleMd: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
  bodyLg: { fontFamily: fonts.regular, fontSize: 18, lineHeight: 26 },
  bodyMd: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  labelLg: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, letterSpacing: 0.1 },
  labelMd: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, letterSpacing: 0.1 },
  labelSm: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  mono: { fontFamily: fonts.mono, fontSize: 14, lineHeight: 20, fontVariant: ['tabular-nums'] },
} as const;

export type TypeVariant = keyof typeof type;

/** Minimum touch target. Elderly screens use `targetLarge`. */
export const target = 48;
export const targetLarge = 56;
