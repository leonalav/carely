import { type ReactNode, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { Artifact, ArtifactAction } from '../../../server/core/types';
import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Button, Row } from '@/components/ui';
import { photos } from '@/data/mock';
import { colors, radius, space } from '@/theme/tokens';

export type RunAction = (action: ArtifactAction, artifact: Artifact) => Promise<void>;

export const ICONS: Record<string, string> = {
  vitals_chart: 'monitor_heart',
  vitals_snapshot: 'favorite',
  stats: 'insights',
  medication_schedule: 'medication',
  adherence: 'task_alt',
  refill_order: 'local_pharmacy',
  medication_info: 'medication',
  caregiver_options: 'groups',
  booking: 'event_available',
  calendar: 'calendar_month',
  visit_report: 'assignment_turned_in',
  live_visit: 'location_on',
  appointment: 'local_hospital',
  spending: 'account_balance_wallet',
  alert: 'warning',
  care_plan: 'assignment',
  documents: 'folder_shared',
  table: 'table_chart',
  receipt: 'check_circle',
};

/** People photos referenced by artifacts ("lan", "minhAnh"...). */
export function photoFor(key?: string | null) {
  return key && key in photos ? photos[key as keyof typeof photos] : undefined;
}

export const statusColor = (s?: string) => (s === 'alert' || s === 'missed' ? colors.error : s === 'watch' || s === 'late' ? colors.warning : colors.primary);

/** Shared look of every artifact: header, body, and its action buttons. */
export function ArtifactFrame({
  artifact,
  onAction,
  children,
  tone = 'default',
  hideActions,
}: {
  artifact: Artifact;
  onAction?: RunAction;
  children: ReactNode;
  tone?: 'default' | 'success' | 'danger' | 'warning';
  hideActions?: boolean;
}) {
  const accent = tone === 'success' ? colors.primary : tone === 'danger' ? colors.error : tone === 'warning' ? colors.warning : colors.primary;
  const tileBg = tone === 'danger' ? colors.errorContainer : tone === 'warning' ? colors.warningContainer : colors.secondaryContainer;
  return (
    <View style={[styles.frame, tone === 'danger' && { borderColor: colors.error }, tone === 'warning' && { borderColor: colors.warning }]} accessibilityLabel={artifact.title}>
      <Row gap={space.sm}>
        <View style={[styles.tile, { backgroundColor: tileBg }]}>
          <Icon name={ICONS[artifact.type] ?? 'widgets'} size={18} color={accent} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="titleMd" numberOfLines={2}>
            {artifact.title}
          </T>
          {artifact.subtitle ? (
            <T variant="labelSm" color={colors.onSurfaceVariant} numberOfLines={1}>
              {artifact.subtitle}
            </T>
          ) : null}
        </View>
      </Row>
      {children}
      {!hideActions && artifact.actions?.length ? <Actions artifact={artifact} actions={artifact.actions} onAction={onAction} /> : null}
    </View>
  );
}

/** Buttons that run an artifact action once, showing progress, success or the error. */
export function Actions({ artifact, actions, onAction }: { artifact: Artifact; actions: ArtifactAction[]; onAction?: RunAction }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const run = async (a: ArtifactAction) => {
    if (!onAction) return;
    setBusy(a.id);
    setError(null);
    try {
      await onAction(a, artifact);
      if (!['show', 'call', 'open'].includes(a.intent)) setDone((d) => [...d, a.id]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const finished = done.length > 0;
  return (
    <View style={{ gap: space.sm }}>
      {actions.map((a, i) => {
        const isDone = done.includes(a.id);
        const primary = a.style === 'primary' || (i === 0 && actions.length === 1);
        return (
          <View key={a.id}>
            {busy === a.id ? (
              <View style={styles.busy}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : (
              <Button
                label={isDone ? 'Done' : a.label}
                icon={isDone ? 'check' : undefined}
                variant={primary ? 'primary' : 'outline'}
                block
                small={!primary}
                disabled={!onAction || isDone || (finished && primary)}
                onPress={() => run(a)}
              />
            )}
          </View>
        );
      })}
      {error ? (
        <T variant="labelSm" color={colors.error}>
          {error}
        </T>
      ) : null}
    </View>
  );
}

/** Label/value row used in several artifacts. */
export function KV({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <T variant="labelMd" color={colors.onSurfaceVariant} style={{ flexShrink: 1 }}>
        {k}
      </T>
      <T variant={strong ? 'titleMd' : 'labelLg'} style={{ flexShrink: 1, textAlign: 'right', marginLeft: space.md }}>
        {v}
      </T>
    </Row>
  );
}

export function Pill({ label, color = colors.primary, bg = colors.secondaryContainer, icon }: { label: string; color?: string; bg?: string; icon?: string }) {
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      {icon ? <Icon name={icon} size={13} color={color} /> : null}
      <T variant="labelSm" color={color}>
        {label}
      </T>
    </View>
  );
}

export const fmtVnd = (n: number) => `${Math.round(n).toLocaleString('en-US')}₫`;
export const vnTime = (iso?: string | null) => (iso ? new Date(new Date(iso).getTime() + 7 * 3600000).toISOString().slice(11, 16) : '—');
export const shortDate = (isoOrDate: string) =>
  new Date(isoOrDate.length === 10 ? `${isoOrDate}T00:00:00Z` : new Date(new Date(isoOrDate).getTime() + 7 * 3600000).toISOString()).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

const styles = StyleSheet.create({
  frame: {
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
  },
  tile: { width: 36, height: 36, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  busy: { height: 44, alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full, alignSelf: 'flex-start' },
});
