import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { Artifact } from '../../../server/core/types';
import { Actions, ArtifactFrame, fmtVnd, KV, photoFor, Pill, type RunAction, shortDate, statusColor, vnTime } from '@/components/artifacts/frame';
import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Avatar, Button, Row } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

type P = { a: Artifact; onAction?: RunAction };

/* ------------------------------------------------------------------ caregivers & booking */

export function CaregiverOptions({ a, onAction }: P) {
  const d = a.data;
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <ArtifactFrame artifact={a} onAction={onAction}>
      {d.options.map((o: any) => (
        <View key={o.id} style={[styles.option, !o.available && { opacity: 0.55 }, picked === o.id && { borderColor: colors.primary, borderWidth: 2 }]}>
          <Row gap={space.sm}>
            <Avatar source={photoFor(o.photo)} initials={o.name.split(' ').pop()?.[0]} size={44} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Row gap={space.xs}>
                <T variant="labelLg" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {o.name}
                </T>
                <Pill label={o.level} icon="verified" />
              </Row>
              <T variant="labelSm" color={colors.onSurfaceVariant} numberOfLines={1}>
                ★ {o.rating} ({o.reviews}) • {o.distanceKm} km
              </T>
              <T variant="labelSm" color={colors.onSurfaceVariant} numberOfLines={1}>
                {o.skills.slice(0, 3).join(' • ')}
              </T>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <T variant="mono">{fmtVnd(o.price)}</T>
              <T variant="labelSm" color={colors.onSurfaceVariant}>
                {fmtVnd(o.rate)}/h
              </T>
              {o.preferred ? <Pill label="Regular" icon="favorite" color={colors.primary} /> : null}
            </View>
          </Row>
          {o.available && o.action ? (
            <Button
              label={picked === o.id ? 'Selected' : `Select ${o.name.split(' ').pop()}`}
              icon={picked === o.id ? 'check' : undefined}
              variant={picked === o.id ? 'tonal' : 'outline'}
              small
              block
              disabled={!onAction || picked !== null}
              onPress={async () => {
                setPicked(o.id);
                try {
                  await onAction?.(o.action, a);
                } catch {
                  setPicked(null);
                }
              }}
            />
          ) : (
            <T variant="labelSm" color={colors.error}>
              Busy at this time
            </T>
          )}
        </View>
      ))}
    </ArtifactFrame>
  );
}

export function Booking({ a, onAction }: P) {
  const d = a.data;
  const unavailable = d.status === 'unavailable';
  return (
    <ArtifactFrame artifact={a} onAction={onAction} tone={unavailable ? 'warning' : 'default'}>
      <Row gap={space.sm}>
        <Avatar source={photoFor(d.caregiver.photo)} initials={d.caregiver.name?.[0]} size={52} />
        <View style={{ flex: 1 }}>
          <T variant="titleMd">{d.caregiver.name}</T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            {d.caregiver.level} • ★ {d.caregiver.rating} ({d.caregiver.reviews} reviews)
          </T>
        </View>
      </Row>
      <View style={styles.when}>
        <DateTile iso={d.start} />
        <View style={{ flex: 1 }}>
          <T variant="titleMd">
            {vnTime(d.start)} – {vnTime(d.end)}
          </T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            {d.service} • {d.hours}h for {d.patient}
          </T>
        </View>
        {unavailable ? <Pill label="Busy" color={colors.error} bg={colors.errorContainer} /> : <Pill label="Available" icon="check" />}
      </View>
      <View style={styles.box}>
        <KV k={`${d.hours}h × ${fmtVnd(d.rate)}`} v={fmtVnd(d.subtotal)} />
        {d.split?.length ? (
          <>
            <View style={styles.splitBar}>
              {d.split.map((s: any, i: number) => (
                <View key={s.name} style={{ flex: s.pct, backgroundColor: i === 0 ? colors.primary : colors.inversePrimary }} />
              ))}
            </View>
            {d.split.map((s: any) => (
              <KV key={s.name} k={`${s.name} • ${s.pct}%`} v={fmtVnd(s.amount)} />
            ))}
          </>
        ) : null}
        <KV k="Total" v={fmtVnd(d.total)} strong />
      </View>
    </ArtifactFrame>
  );
}

function DateTile({ iso }: { iso: string }) {
  const local = new Date(new Date(iso).getTime() + 7 * 3600000);
  return (
    <View style={styles.dateTile}>
      <T variant="labelSm" color={colors.onPrimary}>
        {local.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }).toUpperCase()}
      </T>
      <T variant="titleLg" color={colors.onPrimary}>
        {local.getUTCDate()}
      </T>
      <T variant="labelSm" color={colors.onPrimary}>
        {local.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })}
      </T>
    </View>
  );
}

/* ------------------------------------------------------------------ calendar */

const eventStyle: Record<string, { icon: string; color: string }> = {
  visit: { icon: 'home_health', color: colors.primary },
  appointment: { icon: 'local_hospital', color: colors.tertiary },
  meds: { icon: 'medication', color: colors.onSurfaceVariant },
  booking: { icon: 'hourglass_top', color: colors.warning },
};

export function Calendar({ a, onAction }: P) {
  const days = a.data.days as { date: string; label: string; events: any[] }[];
  const [sel, setSel] = useState(Math.max(0, days.findIndex((d) => d.events.some((e) => e.kind !== 'meds'))));
  const day = days[sel];
  return (
    <ArtifactFrame artifact={a} onAction={onAction}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs }}>
        {days.map((d, i) => {
          const local = new Date(`${d.date}T00:00:00Z`);
          const on = i === sel;
          const kinds = [...new Set(d.events.filter((e) => e.kind !== 'meds').map((e) => e.kind))];
          return (
            <Pressable key={d.date} onPress={() => setSel(i)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.day, on && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
              <T variant="labelSm" color={on ? colors.onPrimary : colors.onSurfaceVariant}>
                {local.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })}
              </T>
              <T variant="titleMd" color={on ? colors.onPrimary : colors.onSurface}>
                {local.getUTCDate()}
              </T>
              <Row gap={2} style={{ height: 6 }}>
                {kinds.map((k) => (
                  <View key={k} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: on ? colors.onPrimary : eventStyle[k]?.color }} />
                ))}
              </Row>
            </Pressable>
          );
        })}
      </ScrollView>
      <T variant="labelMd" color={colors.onSurfaceVariant}>
        {day.label}
      </T>
      {day.events.length ? (
        day.events.map((e, i) => {
          const st = eventStyle[e.kind] ?? eventStyle.meds;
          return (
            <Row key={i} gap={space.sm} style={[styles.event, { borderLeftColor: st.color }]}>
              <View style={{ width: 46 }}>
                <T variant="mono">{e.time}</T>
                {e.end ? (
                  <T variant="labelSm" color={colors.onSurfaceVariant}>
                    {e.end}
                  </T>
                ) : null}
              </View>
              <Icon name={st.icon} size={18} color={st.color} />
              <View style={{ flex: 1 }}>
                <T variant="labelLg">{e.title}</T>
                {e.place ? (
                  <T variant="labelSm" color={colors.onSurfaceVariant} numberOfLines={1}>
                    {e.place}
                  </T>
                ) : null}
              </View>
              {e.status === 'pending' ? <Pill label="Pending" color={colors.warning} bg={colors.warningContainer} /> : null}
              {e.status === 'in_progress' ? <Pill label="Now" /> : null}
            </Row>
          );
        })
      ) : (
        <T color={colors.onSurfaceVariant}>Nothing planned.</T>
      )}
    </ArtifactFrame>
  );
}

/* ------------------------------------------------------------------ visits & appointments */

const moodIcon: Record<string, string> = { great: 'sentiment_very_satisfied', good: 'sentiment_satisfied', okay: 'sentiment_neutral', unwell: 'sentiment_dissatisfied' };

export function VisitReport({ a, onAction }: P) {
  const d = a.data;
  return (
    <ArtifactFrame artifact={a} onAction={onAction}>
      <Row gap={space.sm}>
        <Avatar source={photoFor(d.caregiver.photo)} size={40} />
        <View style={{ flex: 1 }}>
          <T variant="labelLg">{d.caregiver.name}</T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            In {vnTime(d.checkIn)} • Out {vnTime(d.checkOut)}
          </T>
        </View>
        {d.mood ? (
          <View style={{ alignItems: 'center' }}>
            <Icon name={moodIcon[d.mood] ?? 'sentiment_satisfied'} size={26} color={colors.primary} />
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {d.mood}
            </T>
          </View>
        ) : null}
      </Row>
      {d.tasks.total ? (
        <View style={{ gap: 6 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="labelMd">Care tasks</T>
            <T variant="mono">
              {d.tasks.done}/{d.tasks.total}
            </T>
          </Row>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${(d.tasks.done / d.tasks.total) * 100}%` }]} />
          </View>
          {d.tasks.items.map((t: any) => (
            <Row key={t.label} gap={space.xs}>
              <Icon name={t.done ? 'check_circle' : 'radio_button_unchecked'} size={16} color={t.done ? colors.primary : colors.outline} />
              <T variant="labelMd" style={{ flex: 1 }} color={t.done ? colors.onSurface : colors.onSurfaceVariant}>
                {t.label}
              </T>
              <T variant="labelSm" color={colors.onSurfaceVariant}>
                {t.time}
              </T>
            </Row>
          ))}
        </View>
      ) : null}
      {d.vitals?.length ? (
        <Row gap={space.xs} style={{ flexWrap: 'wrap' }}>
          {d.vitals.map((v: any) => (
            <Pill key={v.label} label={`${v.label} ${v.value}`} color={statusColor(v.status)} bg={v.status === 'ok' ? colors.secondaryContainer : colors.warningContainer} />
          ))}
        </Row>
      ) : null}
      {d.notes.map((n: string) => (
        <View key={n} style={styles.quote}>
          <T variant="bodyMd">“{n}”</T>
        </View>
      ))}
      {d.rating ? (
        <Row gap={2}>
          {Array.from({ length: 5 }, (_, i) => (
            <Icon key={i} name={i < d.rating ? 'star' : 'star_border'} size={18} color={colors.warning} />
          ))}
          {d.tip ? (
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {'  '}+{fmtVnd(d.tip)} tip
            </T>
          ) : null}
        </Row>
      ) : null}
    </ArtifactFrame>
  );
}

export function LiveVisit({ a, onAction }: P) {
  const d = a.data;
  const live = d.status === 'in_progress';
  return (
    <ArtifactFrame artifact={a} onAction={onAction}>
      <Row gap={space.sm}>
        <View>
          <Avatar source={photoFor(d.caregiver.photo)} size={48} />
          {live ? <View style={styles.liveDot} /> : null}
        </View>
        <View style={{ flex: 1 }}>
          <T variant="labelLg">{d.caregiver.name}</T>
          <T variant="labelSm" color={live ? colors.primary : colors.onSurfaceVariant}>
            {live ? `On site since ${vnTime(d.checkIn)}` : d.status === 'completed' ? 'Visit finished' : 'Not checked in yet'}
          </T>
        </View>
        <T variant="mono">
          {d.tasksDone}/{d.tasksTotal}
        </T>
      </Row>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${d.tasksTotal ? (d.tasksDone / d.tasksTotal) * 100 : 0}%` }]} />
      </View>
      {d.lastUpdate ? <KV k="Last update" v={`${d.lastUpdate.label} • ${vnTime(d.lastUpdate.at)}`} /> : null}
      {d.nextTask ? <KV k="Next" v={`${d.nextTask.label} • ${d.nextTask.time}`} /> : null}
    </ArtifactFrame>
  );
}

export function Appointment({ a, onAction }: P) {
  const d = a.data;
  return (
    <ArtifactFrame artifact={a} onAction={onAction}>
      <View style={styles.when}>
        <DateTile iso={d.start} />
        <View style={{ flex: 1 }}>
          <T variant="titleMd">
            {vnTime(d.start)} • {d.durationMin} min
          </T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            {d.kind === 'video' ? 'Video call' : d.kind === 'home' ? 'Home visit' : 'In person'}
          </T>
        </View>
      </View>
      <KV k="Where" v={d.place} />
      <KV k="Escort" v={d.escort?.name ?? 'None yet'} />
      {d.prep?.length ? (
        <View style={styles.box}>
          <T variant="labelMd">Before you go</T>
          {d.prep.map((p: string) => (
            <Row key={p} gap={space.xs} style={{ alignItems: 'flex-start' }}>
              <Icon name="check_box_outline_blank" size={16} color={colors.onSurfaceVariant} />
              <T variant="labelMd" style={{ flex: 1 }}>
                {p}
              </T>
            </Row>
          ))}
        </View>
      ) : null}
    </ArtifactFrame>
  );
}

export function CarePlan({ a, onAction }: P) {
  const d = a.data;
  return (
    <ArtifactFrame artifact={a} onAction={onAction}>
      <Row gap={space.xs} style={{ flexWrap: 'wrap' }}>
        {d.conditions.map((c: string) => (
          <Pill key={c} label={c} color={colors.onSecondaryContainer} />
        ))}
      </Row>
      <View style={styles.box}>
        {d.targets.map((t: any) => (
          <KV key={t.label} k={`${t.label} target`} v={t.value} />
        ))}
        <KV k="Diet" v={d.diet} />
      </View>
      <T variant="labelMd">Daily routine</T>
      {d.routine.map((r: any) => (
        <Row key={r.time + r.label} gap={space.sm}>
          <T variant="mono">{r.time}</T>
          <T variant="labelMd" style={{ flex: 1 }}>
            {r.label}
          </T>
        </Row>
      ))}
      <T variant="labelMd">Care needs</T>
      <T variant="labelMd" color={colors.onSurfaceVariant}>
        {d.needs.join(' • ')}
      </T>
    </ArtifactFrame>
  );
}

/* ------------------------------------------------------------------ money, alerts, documents, tables, receipts */

const catColors = [colors.primary, colors.inversePrimary, colors.tertiary, colors.warning, colors.outline];

export function Spending({ a, onAction }: P) {
  const d = a.data;
  return (
    <ArtifactFrame artifact={a} onAction={onAction}>
      <View>
        <T variant="labelSm" color={colors.onSurfaceVariant}>
          Total, last {d.days} days
        </T>
        <T variant="headlineLg">{fmtVnd(d.total)}</T>
      </View>
      <View style={styles.splitBar}>
        {d.byCategory.map((c: any, i: number) => (
          <View key={c.label} style={{ flex: c.amount, backgroundColor: catColors[i % catColors.length] }} />
        ))}
      </View>
      {d.byCategory.map((c: any, i: number) => (
        <Row key={c.label} gap={space.xs}>
          <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: catColors[i % catColors.length] }} />
          <T variant="labelMd" style={{ flex: 1 }}>
            {c.label}
          </T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            {Math.round((c.amount / (d.total || 1)) * 100)}%
          </T>
          <T variant="mono">{fmtVnd(c.amount)}</T>
        </Row>
      ))}
      <View style={styles.box}>
        <T variant="labelMd">Who paid</T>
        {d.split.map((s: any) => (
          <KV key={s.name} k={`${s.name} (${s.pct}% share)`} v={fmtVnd(s.paid)} />
        ))}
        <KV k="Wallet balance" v={fmtVnd(d.balance)} strong />
      </View>
      {d.recent.length ? (
        <View style={{ gap: 6 }}>
          <T variant="labelMd">Recent</T>
          {d.recent.map((r: any, i: number) => (
            <Row key={i} gap={space.sm}>
              <T variant="labelSm" color={colors.onSurfaceVariant} style={{ width: 44 }}>
                {shortDate(r.date)}
              </T>
              <T variant="labelMd" numberOfLines={1} style={{ flex: 1 }}>
                {r.title}
              </T>
              <T variant="mono">{fmtVnd(r.amount)}</T>
            </Row>
          ))}
        </View>
      ) : null}
    </ArtifactFrame>
  );
}

export function AlertCard({ a, onAction }: P) {
  const d = a.data;
  const danger = d.kind === 'sos' || d.severity === 'alert' || d.severity === 'critical';
  return (
    <ArtifactFrame artifact={a} onAction={onAction} tone={d.acknowledged ? 'default' : danger ? 'danger' : 'warning'}>
      <T variant="bodyLg">{d.body}</T>
      {d.acknowledged ? <Pill icon="check" label={`Handled by ${d.ackBy ?? 'family'}`} /> : <Pill icon="priority_high" label="Needs someone to respond" color={colors.error} bg={colors.errorContainer} />}
    </ArtifactFrame>
  );
}

const docIcon: Record<string, string> = { Prescriptions: 'medication', Labs: 'science', Insurance: 'health_and_safety', Discharge: 'local_hospital' };

export function Documents({ a, onAction }: P) {
  return (
    <ArtifactFrame artifact={a} onAction={onAction}>
      {a.data.items.length ? (
        a.data.items.map((d: any) => (
          <Row key={d.id} gap={space.sm}>
            <View style={styles.docIcon}>
              <Icon name={docIcon[d.category] ?? 'description'} size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <T variant="labelLg">{d.title}</T>
              <T variant="labelSm" color={colors.onSurfaceVariant}>
                {d.category} • {shortDate(d.date)}
                {d.by ? ` • ${d.by}` : ''}
              </T>
            </View>
          </Row>
        ))
      ) : (
        <T color={colors.onSurfaceVariant}>No matching documents.</T>
      )}
    </ArtifactFrame>
  );
}

export function Table({ a, onAction }: P) {
  const { columns, rows } = a.data as { columns: string[]; rows: string[][] };
  return (
    <ArtifactFrame artifact={a} onAction={onAction}>
      <ScrollView horizontal>
        <View>
          <Row gap={0} style={styles.tr}>
            {columns.map((c) => (
              <T key={c} variant="labelSm" color={colors.onSurfaceVariant} style={styles.td}>
                {c}
              </T>
            ))}
          </Row>
          {rows.map((r, i) => (
            <Row key={i} gap={0} style={[styles.tr, i % 2 ? { backgroundColor: colors.surfaceLow } : null]}>
              {r.map((v, j) => (
                <T key={j} variant="labelMd" style={styles.td} numberOfLines={2}>
                  {v}
                </T>
              ))}
            </Row>
          ))}
        </View>
      </ScrollView>
      <T variant="labelSm" color={colors.onSurfaceVariant}>
        {rows.length} row{rows.length === 1 ? '' : 's'}
      </T>
    </ArtifactFrame>
  );
}

export function Receipt({ a, onAction }: P) {
  const d = a.data;
  return (
    <ArtifactFrame artifact={a} onAction={onAction} tone="success">
      <View style={styles.box}>
        {d.lines.map((l: any) => (
          <KV key={l.k} k={l.k} v={l.v} />
        ))}
      </View>
      {d.ref ? (
        <T variant="labelSm" color={colors.onSurfaceVariant}>
          Ref {d.ref} • synced to the family and caregiver apps
        </T>
      ) : null}
    </ArtifactFrame>
  );
}

export { Actions };

const styles = StyleSheet.create({
  option: { gap: space.sm, padding: space.sm + 4, borderRadius: radius.md, borderWidth: 1, borderColor: colors.outlineVariant },
  when: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, borderRadius: radius.md, backgroundColor: colors.surfaceLow },
  dateTile: { width: 56, paddingVertical: 6, borderRadius: radius.md, alignItems: 'center', backgroundColor: colors.primary },
  box: { gap: space.sm, padding: space.sm + 4, borderRadius: radius.md, backgroundColor: colors.surfaceLow },
  splitBar: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 2 },
  day: { width: 52, alignItems: 'center', gap: 2, paddingVertical: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: colors.outlineVariant },
  event: { alignItems: 'flex-start', paddingLeft: space.sm, borderLeftWidth: 3 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceHigh, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.primary },
  quote: { padding: space.sm + 4, borderRadius: radius.md, backgroundColor: colors.secondaryContainer },
  liveDot: { position: 'absolute', right: 0, bottom: 0, width: 14, height: 14, borderRadius: 7, backgroundColor: colors.success, borderWidth: 2, borderColor: colors.surfaceLowest },
  docIcon: { width: 36, height: 36, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.secondaryContainer },
  tr: { borderBottomWidth: 1, borderBottomColor: colors.outlineVariant },
  td: { width: 110, paddingVertical: 6, paddingHorizontal: 6 },
});
