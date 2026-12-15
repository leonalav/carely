import { View } from 'react-native';

import { BarChart } from '@/components/bar-chart';
import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import {
  Avatar,
  Badge,
  Button,
  Card,
  HelpButton,
  IconButton,
  IconTile,
  Row,
  Screen,
  SectionHeader,
  TopBar,
  useInfoSheet,
} from '@/components/ui';
import { useElder } from '@/data/elder-context';
import { DISCLAIMER, SUPPORT_LINE } from '@/data/mock';
import { colors, space } from '@/theme/tokens';

/** "Family Health Hub". */
export default function Health() {
  const { active } = useElder();
  const [info, sheet] = useInfoSheet();

  return (
    <Screen
      header={
        <TopBar
          title="Health Hub"
          subtitle={`${active.shortName} • Steady today`}
          leading={<Avatar source={active.photo} initials="NL" size={44} />}
          actions={
            <>
              <IconButton
                name="emergency"
                label="Emergency SOS"
                tone="danger"
                onPress={() => info('Emergency SOS', 'Alerts the caregiver, family and Carely’s 24/7 response team. For a medical emergency call 115.')}
              />
              <HelpButton onPress={() => info('Health Hub help', `Vitals come from the wearable and caregiver logs. Call ${SUPPORT_LINE} for help.`)} />
            </>
          }
        />
      }>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="titleMd">Vitals & 7-day trend</T>
        <Badge label="All normal" icon="check_circle" />
      </Row>
      <Row style={{ alignItems: 'stretch' }}>
        <Vital label="Blood pressure" value={active.vitals.bp} foot="Normal" good />
        <Vital label="Blood sugar" value={active.vitals.sugar} foot="mg/dL • Fasting" />
        <Vital label="SpO₂ / Pulse" value={active.vitals.spo2} foot={active.vitals.pulse} />
      </Row>

      <Card>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <T variant="titleMd">7-day blood pressure</T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              Avg 122/77 mmHg • Wearable + Caregiver logs
            </T>
          </View>
          <Button
            label="+ Log vitals"
            variant="tonal"
            small
            onPress={() => info('Log vitals', 'Enter a blood pressure, sugar or SpO₂ reading. It syncs to the caregiver and family right away.')}
          />
        </Row>
        <BarChart
          values={[126, 124, 120, 122, 125, 121, 124]}
          labels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today']}
          valueLabel="124"
        />
      </Card>

      <SectionHeader title="Medications" action="Full schedule" href="/family/medications" />
      <Card href="/family/medications">
        <Row>
          <IconTile name="medication" tone="success" />
          <View style={{ flex: 1, gap: 2 }}>
            <Row style={{ flexWrap: 'wrap' }}>
              <T variant="titleMd">2/3 taken today</T>
              <Badge label="3 tabs left" icon="inventory_2" tone="warning" />
            </Row>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              95% 7-day adherence • Next at 19:00
            </T>
          </View>
          <Icon name="chevron_right" color={colors.onSurfaceVariant} />
        </Row>
      </Card>

      <SectionHeader title="Care timeline" action="Vault & plan" href="/family/vault" />
      <Card>
        <TimelineItem
          icon="directions_walk"
          title="Minh Anh shift • 09:00 – 13:00"
          sub="En route (12m) • Post-hospital care"
          action="Live"
          href="/family/visit"
        />
        <View style={{ height: 1, backgroundColor: colors.outlineVariant }} />
        <TimelineItem
          icon="local_hospital"
          title="Cho Ray Hospital escort"
          sub="Today 10:30 AM • Cardiology follow-up"
          action="Doctors"
          href="/family/clinicians"
        />
      </Card>

      <Card tone="low" href="/family/ai">
        <Row>
          <IconTile name="auto_awesome" tone="primary" />
          <View style={{ flex: 1 }}>
            <T variant="titleMd">Ask Carely AI about trends</T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {DISCLAIMER}
            </T>
          </View>
          <Icon name="arrow_forward" color={colors.primary} />
        </Row>
      </Card>
      {sheet}
    </Screen>
  );
}

function Vital({ label, value, foot, good }: { label: string; value: string; foot: string; good?: boolean }) {
  return (
    <Card style={{ flex: 1 }} padding={space.sm}>
      <T variant="labelSm" color={colors.onSurfaceVariant}>
        {label}
      </T>
      <T variant="titleLg">{value}</T>
      <Row gap={2}>
        {good ? <Icon name="check_circle" size={14} color={colors.primary} /> : null}
        <T variant="labelSm" color={good ? colors.primary : colors.onSurfaceVariant}>
          {foot}
        </T>
      </Row>
    </Card>
  );
}

function TimelineItem(props: {
  icon: string;
  title: string;
  sub: string;
  action: string;
  href: '/family/visit' | '/family/clinicians';
}) {
  return (
    <Row>
      <IconTile name={props.icon} tone="secondary" size={36} />
      <View style={{ flex: 1 }}>
        <T variant="labelMd">{props.title}</T>
        <T variant="labelSm" color={colors.onSurfaceVariant}>
          {props.sub}
        </T>
      </View>
      <Button label={props.action} variant="neutral" small href={props.href} />
    </Row>
  );
}
