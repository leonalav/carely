import { View } from 'react-native';

import { T } from '@/components/text';
import { colors, radius, space } from '@/theme/tokens';

/**
 * Simple bar chart made of Views (no SVG dependency, works in Expo Go).
 * Bars are scaled between the min and max value so small differences stay visible.
 */
export function BarChart({
  values,
  labels,
  highlight = values.length - 1,
  valueLabel,
  height = 110,
}: {
  values: number[];
  labels: string[];
  /** Index of the bar drawn in the primary color. */
  highlight?: number;
  /** Optional text above the highlighted bar. */
  valueLabel?: string;
  height?: number;
}) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);
  return (
    <View style={{ gap: space.xs }}>
      <View style={{ height, flexDirection: 'row', alignItems: 'flex-end', gap: space.sm }}>
        {values.map((v, i) => {
          const h = 0.3 + 0.7 * ((v - min) / span);
          const active = i === highlight;
          return (
            <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
              {active && valueLabel ? (
                <T variant="labelSm" color={colors.primary}>
                  {valueLabel}
                </T>
              ) : null}
              <View
                style={{
                  width: '100%',
                  height: `${Math.round(h * 85)}%`,
                  borderTopLeftRadius: radius.sm,
                  borderTopRightRadius: radius.sm,
                  backgroundColor: active ? colors.primary : colors.secondaryContainer,
                }}
              />
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {labels.map((l, i) => (
          <T key={i} variant="labelSm" color={colors.onSurfaceVariant} center style={{ flex: 1 }} numberOfLines={1}>
            {l}
          </T>
        ))}
      </View>
    </View>
  );
}
