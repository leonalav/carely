import { useState } from 'react';
import { View } from 'react-native';

import { T } from '@/components/text';
import {
  Badge,
  Button,
  Card,
  HelpButton,
  IconTile,
  Row,
  Screen,
  SectionHeader,
  Sheet,
  TopBar,
  useInfoSheet,
} from '@/components/ui';
import { DISCLAIMER, SUPPORT_LINE } from '@/data/mock';
import { speak } from '@/lib/speech';
import { colors } from '@/theme/tokens';

/** "Medication Schedule & Adherence". */
export default function Medications() {
  const [info, sheet] = useInfoSheet();
  const [eveningTaken, setEveningTaken] = useState(false);
  const [refill, setRefill] = useState<'idle' | 'confirm' | 'ordered'>('idle');
  const taken = eveningTaken ? 3 : 2;

  return (
    <Screen
      header={
        <TopBar
          back="/family/health"
          title="Medications"
          subtitle={`Mrs. Lan (76) • ${taken}/3 taken today`}
          actions={
            <HelpButton
              onPress={() => info('Medications Help', `${DISCLAIMER} For pharmacist questions, call ${SUPPORT_LINE}.`)}
            />
          }
        />
      }>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              7-day adherence
            </T>
            <T variant="headlineMd" color={colors.primary}>
              95% on time
            </T>
            <T color={colors.onSurfaceVariant}>Verified by Minh Anh & voice log</T>
          </View>
          <Button label="Scan pill" icon="photo_camera" variant="tonal" small href="/family/ai/scan?open=1" />
        </Row>
      </Card>

      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="titleMd">Today’s schedule</T>
        <T variant="labelSm" color={colors.onSurfaceVariant}>
          Sun, 13 Dec
        </T>
      </Row>

      <Dose icon="wb_sunny" time="08:00 AM • After breakfast" name="Amlodipine 5mg (1 tab)" note="Blood pressure • Confirmed by Mrs. Lan" taken />
      <Dose icon="light_mode" time="12:30 PM • With lunch" name="Metformin 500mg (1 tab)" note="Blood sugar • Logged by Minh Anh" taken />
      <Card highlight>
        <Dose
          bare
          icon="bedtime"
          time="07:00 PM • Before sleep"
          name="Atorvastatin 10mg (1 tab)"
          note="Cholesterol • Voice reminder scheduled"
          taken={eveningTaken}
        />
        {!eveningTaken ? (
          <Row>
            <Button label="Mark taken" icon="check" style={{ flex: 1 }} onPress={() => setEveningTaken(true)} />
            <Button
              label="Send reminder"
              icon="volume_up"
              variant="neutral"
              style={{ flex: 1 }}
              onPress={() => {
                // Play the reminder here too, so the family hears exactly what Mrs. Lan will hear.
                speak('Bà Lan ơi, bảy giờ tối rồi, bà nhớ uống một viên Atorvastatin trước khi ngủ nhé.', { slow: true });
                info('Voice reminder sent', 'Mrs. Lan’s device will gently read out her 07:00 PM Atorvastatin reminder in Southern Vietnamese (playing a preview now).');
              }}
            />
          </Row>
        ) : null}
      </Card>

      <SectionHeader title="Refill needed" />
      <Card tone="low" highlight="warning">
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Badge label="Only 3 tablets remaining" icon="inventory_2" tone="warning" />
            <T variant="titleMd">Amlodipine 5mg (30 tabs)</T>
            <T color={colors.onSurfaceVariant}>Long Chau Pharmacy • Same-day delivery</T>
          </View>
          <T variant="mono">85,000₫</T>
        </Row>
        {refill === 'ordered' ? (
          <Badge label="Ordered • arriving in 45 min" icon="local_shipping" />
        ) : (
          <Button label="Order refill (85,000₫)" onPress={() => setRefill('confirm')} block />
        )}
      </Card>

      <Sheet
        visible={refill === 'confirm'}
        onClose={() => setRefill('idle')}
        title="Confirm Long Chau refill"
        subtitle="Review cost and delivery before ordering">
        <Card tone="low">
          <T>Item: Amlodipine 5mg (30 tablets)</T>
          <T>Cost: 85,000₫ (MoMo / Family Wallet)</T>
          <T>Deliver to: Mrs. Lan • District 3</T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            You can cancel free within 15 minutes of dispatch.
          </T>
        </Card>
        <Row>
          <Button label="Cancel" variant="neutral" style={{ flex: 1 }} onPress={() => setRefill('idle')} />
          <Button label="Confirm order" style={{ flex: 1 }} onPress={() => setRefill('ordered')} />
        </Row>
      </Sheet>
      {sheet}
    </Screen>
  );
}

function Dose(props: { icon: string; time: string; name: string; note: string; taken?: boolean; bare?: boolean }) {
  const body = (
    <Row style={{ alignItems: 'flex-start' }}>
      <IconTile name={props.icon} tone={props.taken ? 'success' : 'warning'} />
      <View style={{ flex: 1 }}>
        <T variant="labelSm" color={props.taken ? colors.onSurfaceVariant : colors.warning}>
          {props.time}
        </T>
        <T variant="titleMd">{props.name}</T>
        <T color={colors.onSurfaceVariant}>{props.note}</T>
      </View>
      <Badge label={props.taken ? 'Taken' : 'Due'} icon={props.taken ? 'check_circle' : 'schedule'} tone={props.taken ? 'success' : 'warning'} />
    </Row>
  );
  return props.bare ? body : <Card>{body}</Card>;
}
