import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { T } from '@/components/text';
import {
  Badge,
  Button,
  Card,
  HelpButton,
  Row,
  Screen,
  SectionHeader,
  Sheet,
  TopBar,
  useInfoSheet,
} from '@/components/ui';
import { DISCLAIMER, SUPPORT_LINE } from '@/data/mock';
import { BUILDERS } from '../../../server/core/artifacts';
import { ArtifactView } from '@/components/artifacts';
import { useTodayDoses } from '@/lib/care-data';
import { speak } from '@/lib/speech';
import { coreCtx, localDb, runArtifactAction, useStore } from '@/lib/store';
import { colors } from '@/theme/tokens';

/** "Medication Schedule & Adherence". */
export default function Medications() {
  const [info, sheet] = useInfoSheet();
  const [refill, setRefill] = useState<'idle' | 'confirm' | 'ordered'>('idle');
  const { taken, total } = useTodayDoses('lan');
  const store = useStore();
  const schedule = useMemo(() => {
    void store.version;
    return BUILDERS.medication_schedule(localDb, { ...coreCtx(), patientId: 'lan' }, {}).artifact!;
  }, [store.version]);

  return (
    <Screen
      header={
        <TopBar
          back="/family/health"
          title="Medications"
          subtitle={`Mrs. Lan (76) • ${taken}/${total} taken today`}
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
          <Button label="Scan pill" icon="photo_camera" variant="tonal" small href="/family/ai?camera=medicine" />
        </Row>
      </Card>

      {/* Live: doses ticked by Mrs. Lan or Minh Anh appear here within seconds. */}
      <ArtifactView
        artifact={schedule}
        onAction={async (act) => {
          const out = await runArtifactAction(act.intent, act.payload);
          if (act.intent === 'send_reminder') speak('Bà Lan ơi, đến giờ uống thuốc rồi ạ.', { slow: true });
          info(out.artifact?.title ?? 'Done', out.summary);
        }}
      />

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

