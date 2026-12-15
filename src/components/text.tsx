import { Text, type TextProps } from 'react-native';

import { colors, type TypeVariant, type as typeScale } from '@/theme/tokens';

export type TProps = TextProps & {
  variant?: TypeVariant;
  color?: string;
  center?: boolean;
};

/** Text with a design-system type variant. Defaults to body text. */
export function T({ variant = 'bodyMd', color = colors.onSurface, center, style, ...rest }: TProps) {
  return (
    <Text
      {...rest}
      style={[typeScale[variant], { color }, center && { textAlign: 'center' }, style]}
    />
  );
}
