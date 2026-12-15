import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';

import { colors, fonts } from '@/theme/tokens';

export type ChartPoint = { t: string; v: number; v2?: number; status?: string };

const dotColor = (s?: string) => (s === 'alert' ? colors.error : s === 'watch' ? colors.warning : colors.primary);

/**
 * Health trend line chart: target band(s), one or two series (systolic/diastolic),
 * dots coloured by status, and a label on the latest value.
 */
export function LineChart({
  points,
  target,
  height = 168,
}: {
  points: ChartPoint[];
  target?: { min: number; max: number; min2?: number; max2?: number } | null;
  height?: number;
}) {
  const [width, setWidth] = useState(0);
  const padL = 30;
  const padR = 48;
  const padT = 12;
  const padB = 22;
  const two = points.some((p) => p.v2 != null);
  const vals = points.flatMap((p) => (p.v2 != null ? [p.v, p.v2] : [p.v]));
  const bounds = [...vals, ...(target ? [target.min, target.max, ...(two && target.min2 != null ? [target.min2] : [])] : [])];
  const lo = Math.floor(Math.min(...bounds) - 4);
  const hi = Math.ceil(Math.max(...bounds) + 4);
  const w = Math.max(width - padL - padR, 1);
  const h = height - padT - padB;
  const x = (i: number) => padL + (points.length <= 1 ? w / 2 : (i / (points.length - 1)) * w);
  const y = (v: number) => padT + (1 - (v - lo) / (hi - lo || 1)) * h;
  const ticks = [lo, Math.round((lo + hi) / 2), hi];
  const dense = points.length > 16;
  const last = points[points.length - 1];
  const dateLabel = (t: string) =>
    new Date(new Date(t).getTime() + 7 * 3600000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const labelIdx = points.length > 2 ? [0, Math.floor((points.length - 1) / 2), points.length - 1] : points.map((_, i) => i);

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }} accessibilityRole="image" accessibilityLabel={`Chart of ${points.length} readings`}>
      {width > 0 && points.length ? (
        <Svg width={width} height={height}>
          {ticks.map((t) => (
            <Line key={t} x1={padL} x2={padL + w} y1={y(t)} y2={y(t)} stroke={colors.outlineVariant} strokeWidth={0.6} strokeDasharray="3 4" />
          ))}
          {ticks.map((t) => (
            <SvgText key={`l${t}`} x={padL - 6} y={y(t) + 3} fontSize={9} fill={colors.onSurfaceVariant} textAnchor="end" fontFamily={fonts.mono}>
              {t}
            </SvgText>
          ))}
          {target ? <Rect x={padL} width={w} y={y(target.max)} height={Math.max(y(target.min) - y(target.max), 0)} fill={colors.successContainer} opacity={0.55} /> : null}
          {target && two && target.min2 != null && target.max2 != null ? (
            <Rect x={padL} width={w} y={y(target.max2)} height={Math.max(y(target.min2) - y(target.max2), 0)} fill={colors.secondaryContainer} opacity={0.5} />
          ) : null}
          {two ? (
            <Polyline
              points={points.map((p, i) => `${x(i)},${y(p.v2 ?? p.v)}`).join(' ')}
              fill="none"
              stroke={colors.tertiary}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeDasharray="5 3"
            />
          ) : null}
          <Polyline points={points.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')} fill="none" stroke={colors.primary} strokeWidth={2.4} strokeLinejoin="round" />
          {points.map((p, i) =>
            !dense || p.status !== 'ok' || i === points.length - 1 ? (
              <Circle key={i} cx={x(i)} cy={y(p.v)} r={p.status && p.status !== 'ok' ? 4.5 : 3} fill={dotColor(p.status)} stroke={colors.surfaceLowest} strokeWidth={1.5} />
            ) : null,
          )}
          {last ? (
            <SvgText x={x(points.length - 1) + 6} y={y(last.v) + 4} fontSize={10} fill={colors.onSurface} fontFamily={fonts.mono}>
              {last.v2 != null ? `${last.v}/${last.v2}` : last.v}
            </SvgText>
          ) : null}
          {labelIdx.map((i) => (
            <SvgText key={`d${i}`} x={x(i)} y={height - 6} fontSize={9} fill={colors.onSurfaceVariant} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'}>
              {dateLabel(points[i].t)}
            </SvgText>
          ))}
        </Svg>
      ) : null}
    </View>
  );
}
