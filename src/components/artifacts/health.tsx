import { StyleSheet, View } from 'react-native';

import type { Artifact } from '../../../server/core/types';
import { ArtifactFrame, fmtVnd, KV, Pill, type RunAction, shortDate, statusColor, vnTime } from '@/components/artifacts/frame';
import { LineChart } from '@/components/artifacts/line-chart';
import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Row } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

type P = { a: Artifact; onAction?: RunAction };

const statusLabel: Record<string, string> = { ok: 'In range', watch: 'Watch', alert: 'High' };
const trendIcon = (t: string) => (t === 'up' ? 'trending_up' : t === 'down' ? 'trending_down' : 'trending_flat');

/* ------------------------------------------------------------------ vitals */

export function VitalsChart({ a, onAction }: P) {
  const d = a.data;
  const s = d.stats;
  const bp = d.metric === 'bp';
  const avg = bp ? `${Math.round(s.avg)}/${Math.round(s.avg2 ?? 0)}` : `${s.avg}`;
  return (
    <ArtifactFrame artifact={a} onAction={onAction}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <View>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            {d.days}-day average
          </T>
          <Row gap={4} style={{ alignItems: 'baseline' }}>
            <T variant="headlineLg">{avg}</T>
            <T variant="labelMd" color={colors.onSurfaceVariant}>
              {d.unit}
            </T>
          </Row>
        </View>
        <Pill
          icon={trendIcon(s.trend)}
          label={s.trend === 'flat' ? 'Steady' : `${s.delta > 0 ? '+' : ''}${s.delta} ${s.trend === 'up' ? 'rising' : 'falling'}`}
          color={s.trend === 'up' && bp ? colors.warning : colors.primary}
          bg={s.trend === 'up' && bp ? colors.warningContainer : colors.secondaryContainer}
        />
      </Row>
      <LineChart points={d.points} target={d.target} />
      <Row gap={space.md} style={{ flexWrap: 'wrap' }}>
        <Legend color={colors.primary} label={bp ? 'Systolic' : d.label} />
        {bp ? <Legend color={colors.tertiary} label="Diastolic" dashed /> : null}
        {d.target ? <Legend color={colors.successContainer} label={`Target ${d.target.min}–${d.target.max}${bp ? ` / ${d.target.min2}–${d.target.max2}` : ''}`} block /> : null}
      </Row>
      <Row gap={space.sm}>
        <Stat label="Lowest" value={`${s.min ?? '—'}`} />
        <Stat label="Highest" value={`${s.max ?? '—'}`} />
        <Stat label="Flagged" value={`${s.outOfRange}/${s.count}`} warn={s.outOfRange > 0} />
      </Row>
      {d.outOfRangePoints?.length ? (
        <T variant="labelSm" color={colors.onSurfaceVariant}>
          Highest flagged: {d.outOfRangePoints[0].v}
          {d.outOfRangePoints[0].v2 != null ? `/${d.outOfRangePoints[0].v2}` : ''} {d.unit} on {shortDate(d.outOfRangePoints[0].t)}
        </T>
      ) : null}
    </ArtifactFrame>
  );
}

function Legend({ color, label, dashed, block }: { color: string; label: string; dashed?: boolean; block?: boolean }) {
  return (
    <Row gap={4}>
      <View style={block ? { width: 12, height: 10, borderRadius: 2, backgroundColor: color } : { width: 14, height: 0, borderTopWidth: 2.4, borderColor: color, borderStyle: dashed ? 'dashed' : 'solid' }} />
      <T variant="labelSm" color={colors.onSurfaceVariant}>
        {label}
      </T>
    </Row>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <View style={[styles.stat, warn && { backgroundColor: colors.warningContainer }]}>
      <T variant="labelSm" color={colors.onSurfaceVariant}>
        {label}
      </T>
      <T variant="mono" color={warn ? colors.warning : colors.onSurface}>
        {value}
      </T>
    </View>
  );
}

export function VitalsSnapshot({ a, onAction }: P) {
  return (
    <ArtifactFrame artifact={a} onAction={onAction}>
      <View style={styles.grid}>
        {a.data.items.map((i: any) => (
          <View key={i.metric} style={[styles.tile, { borderColor: i.status === 'ok' ? colors.outlineVariant : statusColor(i.status) }]}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T variant="labelSm" color={colors.onSurfaceVariant}>
                {i.label}
              </T>
              <View style={[styles.dot, { backgroundColor: statusColor(i.status) }]} />
            </Row>
            <Row gap={3} style={{ alignItems: 'baseline' }}>
              <T variant="titleLg">{i.value}</T>
              <T variant="labelSm" color={colors.onSurfaceVariant}>
                {i.unit}
              </T>
            </Row>
            <T variant="labelSm" color={i.status === 'ok' ? colors.onSurfaceVariant : statusColor(i.status)}>
              {statusLabel[i.status]} • {i.at ? vnTime(i.at) : '—'}
              {i.by ? ` • ${i.by}` : ''}
            </T>
          </View>
        ))}
      </View>
    </ArtifactFrame>
  );
}

export function Stats({ a, onAction }: P) {
  return (
    <ArtifactFrame artifact={a} onAction={onAction}>
      <View style={styles.grid}>
        {a.data.items.map((i: any) => (
          <View key={i.label} style={styles.tile}>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {i.label}
            </T>
            <Row gap={4}>
              <T variant="titleLg" numberOfLines={1} style={{ flexShrink: 1 }}>
                {i.value}
              </T>
              {i.trend ? <Icon name={trendIcon(i.trend)} size={18} color={colors.onSurfaceVariant} /> : null}
            </Row>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {i.sub}
            </T>
          </View>
        ))}
      </View>
    </ArtifactFrame>
  );
}

/* ------------------------------------------------------------------ medicines */

const doseStyle: Record<string, { icon: string; color: string; label: string }> = {
  taken: { icon: 'check_circle', color: colors.primary, label: 'Taken' },
  pending: { icon: 'schedule', color: colors.onSurfaceVariant, label: 'Due' },
  late: { icon: 'error', color: colors.warning, label: 'Late' },
  missed: { icon: 'cancel', color: colors.error, label: 'Missed' },
  skipped: { icon: 'remove_circle', color: colors.outline, label: 'Skipped' },
};

export function MedicationSchedule({ a, onAction }: P) {
  const d = a.data;
  const taken = d.doses.filter((x: any) => x.status === 'taken').length;
  return (
    <ArtifactFrame artifact={a} onAction={onAction}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="labelMd">
          {taken} of {d.doses.length} taken
        </T>
        <Pill label={`${d.adherence7d}% this week`} icon="task_alt" />
      </Row>
      <View>
        {d.doses.map((x: any, i: number) => {
          const st = doseStyle[x.status] ?? doseStyle.pending;
          return (
            <Row key={x.id} gap={space.sm} style={{ alignItems: 'stretch' }}>
              <View style={{ width: 44, paddingTop: 2 }}>
                <T variant="mono">{x.time}</T>
              </View>
              <View style={{ alignItems: 'center' }}>
                <Icon name={st.icon} size={20} color={st.color} />
                {i < d.doses.length - 1 ? <View style={styles.rail} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: space.md }}>
                <T variant="labelLg">{x.med}</T>
                <T variant="labelSm" color={colors.onSurfaceVariant}>
                  {x.dose} • {x.withFood}
                </T>
                <T variant="labelSm" color={st.color}>
                  {st.label}
                  {x.status === 'taken' && x.at ? ` ${vnTime(x.at)}${x.by ? ` • ${x.by}` : ''}` : ''}
                </T>
              </View>
            </Row>
          );
        })}
      </View>
    </ArtifactFrame>
  );
}

export function Adherence({ a, onAction }: P) {
  const d = a.data;
  return (
    <ArtifactFrame artifact={a} onAction={onAction}>
      <Row style={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View>
          <T variant="displayLg" color={d.overall >= 90 ? colors.primary : colors.warning}>
            {d.overall}%
          </T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            doses taken on time
          </T>
        </View>
        <View style={styles.strip} accessibilityLabel="Daily adherence">
          {d.daily.map((x: any) => (
            <View key={x.date} style={[styles.stripBar, { height: 6 + (x.pct / 100) * 34, backgroundColor: x.pct === 100 ? colors.primary : x.pct >= 75 ? colors.inversePrimary : colors.warning }]} />
          ))}
        </View>
      </Row>
      {d.perMed.map((m: any) => (
        <View key={m.name} style={{ gap: 4 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="labelMd">{m.name}</T>
            <T variant="mono">
              {m.taken}/{m.total}
            </T>
          </Row>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${m.pct}%`, backgroundColor: m.pct >= 90 ? colors.primary : colors.warning }]} />
          </View>
          {m.missed.length ? (
            <T variant="labelSm" color={colors.error}>
              Missed {m.missed.map((x: string) => shortDate(x)).join(', ')}
            </T>
          ) : null}
        </View>
      ))}
    </ArtifactFrame>
  );
}

export function RefillOrder({ a, onAction }: P) {
  const d = a.data;
  const pct = Math.min(1, d.daysLeft / 14);
  return (
    <ArtifactFrame artifact={a} onAction={onAction} tone={d.daysLeft <= 3 ? 'warning' : 'default'}>
      <View style={{ gap: 6 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="labelMd">
            {d.stock} tablets left • {d.daysLeft} day{d.daysLeft === 1 ? '' : 's'}
          </T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            {d.perDay}/day
          </T>
        </Row>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: d.daysLeft <= 3 ? colors.error : d.daysLeft <= 7 ? colors.warning : colors.primary }]} />
        </View>
      </View>
      <View style={styles.box}>
        <KV k="Quantity" v={`${d.qty} tablets`} />
        <KV k="Pharmacy" v={d.pharmacy} />
        <KV k="Delivery" v={`~${d.eta}`} />
        <KV k="Prescribed by" v={d.prescriber ?? '—'} />
        <KV k="Total" v={fmtVnd(d.price)} strong />
      </View>
    </ArtifactFrame>
  );
}

export function MedicationInfo({ a, onAction }: P) {
  const d = a.data;
  return (
    <ArtifactFrame artifact={a} onAction={onAction} tone={d.matched ? 'default' : 'warning'}>
      <Pill
        icon={d.matched ? 'verified' : 'help'}
        label={d.matched ? 'On the prescription' : 'Not prescribed'}
        color={d.matched ? colors.primary : colors.warning}
        bg={d.matched ? colors.successContainer : colors.warningContainer}
      />
      {d.purpose ? <KV k="For" v={d.purpose} /> : null}
      {d.schedule?.length ? (
        <Row gap={space.xs} style={{ flexWrap: 'wrap' }}>
          {d.schedule.map((s: any) => (
            <Pill key={s.time} icon="schedule" label={`${s.time} • ${s.dose} • ${s.withFood}`} color={colors.onSecondaryContainer} />
          ))}
        </Row>
      ) : null}
      {d.stock != null ? <KV k="In stock" v={`${d.stock} tablets`} /> : null}
      <View style={[styles.box, { backgroundColor: colors.warningContainer }]}>
        <Row gap={space.xs} style={{ alignItems: 'flex-start' }}>
          <Icon name="info" size={16} color={colors.warning} />
          <T variant="labelMd" style={{ flex: 1 }}>
            {d.caution}
          </T>
        </Row>
      </View>
    </ArtifactFrame>
  );
}

const styles = StyleSheet.create({
  stat: { flex: 1, gap: 2, padding: space.sm, borderRadius: radius.md, backgroundColor: colors.surfaceLow },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: { flexBasis: '47%', flexGrow: 1, gap: 2, padding: space.sm + 2, borderRadius: radius.md, borderWidth: 1, borderColor: colors.outlineVariant },
  dot: { width: 8, height: 8, borderRadius: 4 },
  rail: { flex: 1, width: 2, backgroundColor: colors.outlineVariant, marginVertical: 2 },
  strip: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 40 },
  stripBar: { width: 7, borderRadius: 2 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceHigh, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  box: { gap: space.sm, padding: space.sm + 4, borderRadius: radius.md, backgroundColor: colors.surfaceLow },
});
