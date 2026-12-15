import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BarChart } from '@/components/bar-chart';
import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ChipGroup,
  Chip,
  Field,
  Grid,
  HelpButton,
  IconButton,
  IconTile,
  Row,
  Screen,
  SectionHeader,
  Segmented,
  Sheet,
  useInfoSheet,
} from '@/components/ui';
import { useElder } from '@/data/elder-context';
import { photos, SUPPORT_LINE } from '@/data/mock';
import { ackAlert, useLastVisit, useLatestVitals, useOpenAlerts, useTodayDoses, useTodayVisit, vnTime } from '@/lib/care-data';
import { colors, radius, space } from '@/theme/tokens';

/** "Family App Home". */
export default function FamilyHome() {
  const { active } = useElder();
  const [info, sheet] = useInfoSheet();
  const [switcher, setSwitcher] = useState(false);
  const [trends, setTrends] = useState<Metric | null>(null);
  // Live, shared with the caregiver's and Mrs. Lan's apps.
  const today = useTodayVisit({ patientId: active.id });
  const vitals = useLatestVitals(active.id);
  const doses = useTodayDoses(active.id);
  const alerts = useOpenAlerts(active.id);
  const lastVisit = useLastVisit(active.id);
  const cgName = today.caregiver?.short_name ?? 'Minh Anh';
  const visitBadge = !today.visit
    ? 'No visit today'
    : today.visit.status === 'in_progress'
      ? `On site since ${vnTime(today.visit.check_in_at)}`
      : today.visit.status === 'completed'
        ? `Finished ${vnTime(today.visit.check_out_at)}`
        : `Starts ${vnTime(today.visit.start_at)}`;
  const vit = (k: string, fallback: string) => vitals[k]?.value ?? fallback;

  return (
    <Screen
      header={
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Switch elder profile"
            onPress={() => setSwitcher(true)}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Avatar source={active.photo} initials={active.shortName.slice(0, 2)} size={44} />
            <View style={{ flex: 1 }}>
              <Row gap={2}>
                <T variant="titleMd" numberOfLines={1}>
                  {active.shortName}
                </T>
                <Icon name="expand_more" size={20} />
              </Row>
              <T variant="labelSm" color={colors.primary} numberOfLines={1}>
                {active.meta.split(',')[0]} • +1 profile
              </T>
            </View>
          </Pressable>
          <IconButton
            name="emergency"
            label="Emergency SOS"
            tone="danger"
            onPress={() =>
              info(
                'Emergency SOS Escalation',
                'Trigger emergency dispatch to alert caregiver Minh Anh, all 3 family members, and Carely’s 24/7 response team.',
              )
            }
          />
          <IconButton
            name="notifications"
            label="Alerts"
            badge={alerts.length ? String(alerts.length) : undefined}
            onPress={() =>
              info(
                `Active alerts (${alerts.length})`,
                alerts.length ? alerts.map((a) => `${vnTime(a.created_at)} ${a.body}`).join('\n') : 'No open alerts. Missed doses, abnormal vitals and SOS from Mrs. Lan or the caregiver show up here.',
              )
            }
          />
          <HelpButton compact onPress={() => info('24/7 Carely Support', `Call ${SUPPORT_LINE} anytime.`)} />
        </View>
      }>
      {alerts.map((a) => (
        <Card key={a.id} highlight="warning" style={{ borderColor: colors.error, backgroundColor: colors.errorContainer }}>
          <Row>
            <Icon name="emergency" color={colors.error} />
            <View style={{ flex: 1 }}>
              <T variant="titleMd" color={colors.onErrorContainer}>
                {a.kind === 'sos' ? `SOS from ${a.who}` : 'Alert'} • {vnTime(a.created_at)}
              </T>
              <T variant="labelSm" color={colors.onErrorContainer}>
                {a.body}
              </T>
            </View>
          </Row>
          <Row>
            <Button label="Call 115" icon="call" variant="danger" small style={{ flex: 1 }} onPress={() => info('Calling 115', 'Emergency services are being called.')} />
            <Button label="I’m handling it" icon="check" variant="inverse" small style={{ flex: 1 }} onPress={() => ackAlert(a.id, 'minh')} />
          </Row>
        </Card>
      ))}

      {/* 1. Primary actions */}
      <Row>
        <Button label="Book caregiver" icon="add_circle" href="/family/book" style={{ flex: 1 }} />
        <Button label="Doctor / Nurse" icon="stethoscope" variant="tonal" href="/family/clinicians" style={{ flex: 1 }} />
      </Row>

      {/* 2. Live visit card */}
      <Card highlight>
        <Row style={{ alignItems: 'flex-start' }}>
          <Avatar source={photos.minhAnh} size={52} />
          <View style={{ flex: 1, gap: 2 }}>
            <Badge label={visitBadge} icon={today.visit?.status === 'in_progress' ? 'location_on' : 'schedule'} tone={today.visit?.status === 'in_progress' ? 'success' : 'secondary'} />
            <T variant="titleMd">{cgName} • Preferred</T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              09:00 – 13:00 • Post-hospital care
            </T>
          </View>
          <IconButton
            name="share"
            label="Share visit status"
            onPress={() =>
              info('Share Live Visit Status', 'Send a live tracking link for Minh Anh’s 09:00 AM visit to your family members.')
            }
          />
        </Row>
        <Row style={styles.inlineNote}>
          <Icon name="verified_user" size={18} color={colors.primary} />
          <T variant="labelSm" style={{ flex: 1 }}>
            {today.total ? `${today.done}/${today.total} tasks done${today.last ? ` • ${today.last.label}` : ''}` : 'GPS check-in & checklist ready'}
          </T>
          <Button label="Track" variant="text" href="/family/visit" />
        </Row>
        <Row>
          <Button label="Live map" icon="location_on" variant="neutral" href="/family/visit" style={{ flex: 1 }} />
          <Button
            label="Chat / Call"
            icon="call"
            variant="neutral"
            style={{ flex: 1 }}
            onPress={() =>
              info('In-App Chat & Calls', 'Message or start a voice/video call with caregiver Tran Minh Anh or directly with Mrs. Lan.')
            }
          />
        </Row>
      </Card>

      {/* 3. Vitals */}
      <SectionHeader title="Health & vitals today" action="Trends" onAction={() => setTrends('bp')} />
      <Row style={{ alignItems: 'stretch' }}>
        <VitalTile
          label="Blood pressure"
          value={vit('bp', active.vitals.bp)}
          foot={vitals.bp ? `${vitals.bp.status === 'ok' ? 'Normal' : 'High'} • ${vnTime(vitals.bp.at)}` : 'Normal'}
          footIcon={vitals.bp?.status === 'ok' ? 'check_circle' : 'error'}
          onPress={() => setTrends('bp')}
        />
        <VitalTile label="Blood sugar" value={vit('sugar', active.vitals.sugar)} foot="mg/dL" onPress={() => setTrends('sugar')} />
        <VitalTile label="SpO₂ / Pulse" value={vitals.spo2 ? `${vitals.spo2.value}%` : active.vitals.spo2} foot={vitals.pulse ? `${vitals.pulse.value} bpm` : active.vitals.pulse} onPress={() => setTrends('spo2')} />
      </Row>
      <Row style={{ alignItems: 'stretch' }}>
        <Card href="/family/medications" style={{ flex: 1 }}>
          <Row>
            <IconTile name="medication" tone="success" size={36} />
            <T variant="labelSm" color={colors.primary}>
              {doses.taken}/{doses.total} taken
            </T>
          </Row>
          <T variant="titleMd">Medications</T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            {doses.next ? `Next ${doses.next.time} • ${doses.next.name}` : 'All done today'}
          </T>
        </Card>
        <Card
          style={{ flex: 1 }}
          onPress={() =>
            info(
              'Appointment Calendar',
              'Today 10:30 AM: Cho Ray Clinic cardiology follow-up with caregiver escort and wheelchair-accessible transport.',
            )
          }>
          <Row>
            <IconTile name="event" tone="warning" size={36} />
            <T variant="labelSm" color={colors.warning}>
              10:30 AM
            </T>
          </Row>
          <T variant="titleMd">Clinic visit</T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            Cho Ray escort
          </T>
        </Card>
      </Row>

      {/* 4. Visit digest */}
      <Card href={{ pathname: '/family/visit', params: { tab: 'summary' } }}>
        <Row>
          <IconTile name="summarize" />
          <View style={{ flex: 1 }}>
            <T variant="titleMd">Yesterday’s visit report</T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {lastVisit ? `Mood: ${lastVisit.mood ?? '—'} • ${lastVisit.summary ?? ''}` : 'Mood: Great • Ate full lunch • 2 photos'}
            </T>
          </View>
          <Icon name="chevron_right" color={colors.onSurfaceVariant} />
        </Row>
      </Card>

      {/* 5. Manage care */}
      <SectionHeader title="Manage care & account" />
      <Grid columns={3}>
        {[
          <ModuleTile key="t" icon="timeline" title="Health timeline" sub="Visits & notes" href="/family/health" />,
          <ModuleTile key="v" icon="folder_shared" title="Document vault" sub="Rx, BHYT, IDs" href="/family/vault" />,
          <ModuleTile key="c" icon="assignment" title="Care plan" sub="Needs & diet" href={{ pathname: '/family/vault', params: { tab: 'careplan' } }} />,
          <ModuleTile key="w" icon="account_balance_wallet" title="Plan & wallet" sub="MoMo, split pay" href="/family/wallet" />,
          <ModuleTile key="a" icon="forum" title="Carely AI" sub="Scan & ask" href="/family/ai" />,
          <ModuleTile
            key="s"
            icon="support_agent"
            title="24/7 Support"
            sub="Hotline & FAQ"
            onPress={() =>
              info('24/7 Support, Reviews & Disputes', 'Reach our care hotline, browse FAQs, rate completed visits, or open an incident/refund review.')
            }
          />,
        ]}
      </Grid>

      {/* 6. Carely AI */}
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="titleMd">Carely AI</T>
        <Badge label="Chat & Voice" icon="forum" tone="secondary" />
      </Row>
      <Row style={{ alignItems: 'stretch' }}>
        <Card href="/family/ai?camera=medicine" style={{ flex: 1 }}>
          <IconTile name="photo_camera" tone="primary" />
          <T variant="titleMd">Medication look-up</T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            Snap pill or box to ask AI
          </T>
        </Card>
        <Card href="/family/ai" style={{ flex: 1 }}>
          <IconTile name="mic" tone="primary" />
          <T variant="titleMd">Healthcare agents</T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            Stats, order meds & act
          </T>
        </Card>
      </Row>

      <ElderSwitcher visible={switcher} onClose={() => setSwitcher(false)} />
      <TrendsSheet metric={trends} onClose={() => setTrends(null)} onMetric={setTrends} />
      {sheet}
    </Screen>
  );
}

function VitalTile(props: { label: string; value: string; foot: string; footIcon?: string; onPress: () => void }) {
  return (
    <Card onPress={props.onPress} style={{ flex: 1 }} padding={space.sm}>
      <T variant="labelSm" color={colors.onSurfaceVariant}>
        {props.label}
      </T>
      <T variant="titleLg" style={{ fontVariant: ['tabular-nums'] }}>
        {props.value}
      </T>
      <Row gap={2}>
        {props.footIcon ? <Icon name={props.footIcon} size={14} color={colors.primary} /> : null}
        <T variant="labelSm" color={props.footIcon ? colors.primary : colors.onSurfaceVariant}>
          {props.foot}
        </T>
      </Row>
    </Card>
  );
}

function ModuleTile(props: {
  icon: string;
  title: string;
  sub: string;
  href?: Parameters<typeof Card>[0]['href'];
  onPress?: () => void;
}) {
  return (
    <Card href={props.href} onPress={props.onPress} padding={space.sm} style={{ minHeight: 112 }}>
      <IconTile name={props.icon} tone="plain" size={36} />
      <T variant="labelMd">{props.title}</T>
      <T variant="labelSm" color={colors.onSurfaceVariant}>
        {props.sub}
      </T>
    </Card>
  );
}

/* ------------------------------------------------ elder profile switcher */

function ElderSwitcher({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { elders, active, select, add } = useElder();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', age: '', city: '' });
  const [need, setNeed] = useState('Daily living & companionship');

  const close = () => {
    setAdding(false);
    onClose();
  };
  const save = () => {
    if (!form.name.trim() || !form.age.trim() || !form.city.trim()) return;
    add({
      name: `${form.name} (${form.age})`,
      shortName: `${form.name} (${form.age})`,
      meta: form.city,
      care: need,
    });
    setForm({ name: '', age: '', city: '' });
    close();
  };

  return (
    <Sheet visible={visible} onClose={close} title="Elder profiles" subtitle="Switch profile or add a parent/grandparent">
      {elders.map((e) => {
        const isActive = e.id === active.id;
        return (
          <Pressable
            key={e.id}
            accessibilityRole="button"
            onPress={() => {
              select(e.id);
              close();
            }}
            style={[styles.elderOption, isActive && { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.surfaceLow }]}>
            {e.photo ? <Avatar source={e.photo} size={44} /> : <IconTile name="elderly" />}
            <View style={{ flex: 1 }}>
              <T variant="titleMd">{e.name}</T>
              <T variant="labelSm" color={colors.onSurfaceVariant}>
                {e.meta} • {e.care}
              </T>
            </View>
            {isActive ? <Icon name="check_circle" color={colors.primary} /> : null}
          </Pressable>
        );
      })}
      {adding ? (
        <Card tone="low">
          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="titleMd">New elder profile</T>
            <Button label="Cancel" variant="text" onPress={() => setAdding(false)} />
          </Row>
          <Field label="Full name" value={form.name} onChange={(name) => setForm({ ...form, name })} placeholder="e.g. Mrs. Tran Thi Mai" />
          <Field label="Age" value={form.age} onChange={(age) => setForm({ ...form, age })} placeholder="78" keyboard="number-pad" />
          <Field label="City / district" value={form.city} onChange={(city) => setForm({ ...form, city })} placeholder="Da Nang" />
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            Care need
          </T>
          <ChipGroup>
            {['Daily living & companionship', 'Post-hospital recovery', 'Dementia & memory care', 'Remote city family care'].map((n) => (
              <Chip key={n} label={n} selected={need === n} onPress={() => setNeed(n)} />
            ))}
          </ChipGroup>
          <Button label="Save & start care assessment" onPress={save} block />
        </Card>
      ) : (
        <Button label="Add another elder profile" icon="person_add" variant="tonal" onPress={() => setAdding(true)} block />
      )}
    </Sheet>
  );
}

/* ------------------------------------------------ vitals trends */

type Metric = 'bp' | 'sugar' | 'spo2';
type Range = '1d' | '7d' | '30d' | '6m' | '1y';

const rangeLabels: Record<Range, string[]> = {
  '1d': ['6AM', '9AM', '12PM', '3PM', '6PM', '9PM'],
  '7d': ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  '30d': ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'],
  '6m': ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  '1y': ['Q1', 'Q2', 'Q3', 'Q4'],
};

const series: Record<Metric, Record<Range, { avg: string; label: string; values: number[] }>> = {
  bp: {
    '1d': { avg: '124/78 mmHg', label: '24-hour average', values: [122, 126, 124, 121, 125, 124] },
    '7d': { avg: '122/78 mmHg', label: '7-day average', values: [126, 124, 120, 122, 125, 121, 124] },
    '30d': { avg: '124/79 mmHg', label: '30-day average', values: [127, 125, 123, 122] },
    '6m': { avg: '126/80 mmHg', label: '6-month average', values: [132, 130, 128, 126, 124, 122] },
    '1y': { avg: '127/81 mmHg', label: '1-year average', values: [134, 130, 126, 123] },
  },
  sugar: {
    '1d': { avg: '108 mg/dL', label: '24-hour average', values: [98, 118, 112, 105, 114, 108] },
    '7d': { avg: '105 mg/dL', label: '7-day average', values: [102, 108, 104, 110, 106, 103, 108] },
    '30d': { avg: '108 mg/dL', label: '30-day average', values: [114, 110, 106, 105] },
    '6m': { avg: '111 mg/dL', label: '6-month average', values: [120, 116, 112, 110, 108, 106] },
    '1y': { avg: '112 mg/dL', label: '1-year average', values: [122, 115, 110, 107] },
  },
  spo2: {
    '1d': { avg: '98% • 72 bpm', label: '24-hour average', values: [98, 99, 98, 97, 98, 98] },
    '7d': { avg: '98% • 72 bpm', label: '7-day average', values: [97, 98, 98, 99, 98, 97, 98] },
    '30d': { avg: '98% • 74 bpm', label: '30-day average', values: [97, 98, 98, 98] },
    '6m': { avg: '97% • 75 bpm', label: '6-month average', values: [96, 97, 97, 98, 98, 98] },
    '1y': { avg: '97% • 75 bpm', label: '1-year average', values: [96, 97, 98, 98] },
  },
};

function TrendsSheet({
  metric,
  onClose,
  onMetric,
}: {
  metric: Metric | null;
  onClose: () => void;
  onMetric: (m: Metric) => void;
}) {
  const { active } = useElder();
  const [range, setRange] = useState<Range>('7d');
  const data = series[metric ?? 'bp'][range];
  return (
    <Sheet visible={!!metric} onClose={onClose} title="Health & vitals trends" subtitle={`${active.shortName} • Target range tracking`}>
      <Segmented
        value={metric ?? 'bp'}
        onChange={onMetric}
        options={[
          { key: 'bp', label: 'Blood pressure' },
          { key: 'sugar', label: 'Blood sugar' },
          { key: 'spo2', label: 'SpO₂' },
        ]}
      />
      <ChipGroup>
        {(Object.keys(rangeLabels) as Range[]).map((r) => (
          <Chip key={r} label={r.toUpperCase()} selected={r === range} onPress={() => setRange(r)} />
        ))}
      </ChipGroup>
      <Card tone="low">
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {data.label}
            </T>
            <T variant="titleLg">{data.avg}</T>
          </View>
          <Badge label="Within target" icon="check_circle" />
        </Row>
        <BarChart values={data.values} labels={rangeLabels[range]} />
      </Card>
      <Button label="Done" onPress={onClose} block />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingTop: space.sm,
    paddingBottom: space.md,
    backgroundColor: colors.surfaceLowest,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  inlineNote: {
    backgroundColor: colors.surfaceLow,
    borderRadius: radius.md,
    paddingLeft: space.sm,
  },
  elderOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
  },
});
