import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AiHeader, AiMessage, AiShell, UserMessage } from '@/components/ai-shell';
import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Badge, Button, Card, Disclaimer, HelpButton, Row, Sheet, useInfoSheet } from '@/components/ui';
import { DISCLAIMER } from '@/data/mock';
import { colors, radius, space } from '@/theme/tokens';

const samples = [
  {
    title: 'AMLODIPINE 5mg',
    sub: 'STADA • 30 tablets',
    tag: 'Photo • Amlodipine 5mg',
    name: 'Amlodipine 5mg (STADA)',
    answer: 'for blood pressure control. It matches Mrs. Lan’s Cho Ray prescription and has no interactions with her Metformin 500mg.',
    dose: '1 tab • 07:00 PM',
    withFood: 'After dinner',
  },
  {
    title: 'METFORMIN 500mg',
    sub: 'Glucophage • 60 tabs',
    tag: 'Photo • Metformin 500mg',
    name: 'Metformin 500mg',
    answer: 'for blood sugar management. Mrs. Lan takes 1 tablet at 08:00 AM and 06:00 PM with meals.',
    dose: '1 tab • 08:00 / 18:00',
    withFood: 'With meals',
  },
];

/**
 * "Carely AI — Medication Look-Up".
 * The camera frame is simulated; wire in expo-camera to capture a real photo.
 */
export default function MedLookup() {
  const [i, setI] = useState(0);
  const [scheduled, setScheduled] = useState(false);
  const [order, setOrder] = useState<'idle' | 'confirm' | 'done'>('idle');
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [info, sheet] = useInfoSheet();
  const s = samples[i];

  const snap = () => {
    setI((n) => (n + 1) % samples.length);
    setScheduled(false);
  };

  return (
    <AiShell
      active="scan"
      placeholder="Ask about this pill..."
      onSend={(q) => setFollowUps((f) => [...f, q])}
      header={
        <AiHeader
          back
          title="Pill scanner"
          right={
            <HelpButton
              compact
              onPress={() =>
                info('24/7 Carely AI Support', `Point your camera at any pill box or blister pack to verify dosage against Mrs. Lan’s Carely prescriptions. ${DISCLAIMER}`)
              }
            />
          }
        />
      }>
      <Card highlight>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={space.xs}>
            <Icon name="photo_camera" size={18} color={colors.primary} />
            <T variant="titleMd">Camera capture</T>
          </Row>
          <Badge label="Matched" icon="check_circle" />
        </Row>
        <View style={styles.viewfinder} accessibilityLabel={`Captured photo of ${s.title}`}>
          <View style={styles.box}>
            <View style={styles.boxStripe} />
            <View style={{ flex: 1, padding: space.sm, gap: 2 }}>
              <T variant="labelLg">{s.title}</T>
              <T variant="labelSm" color={colors.onSurfaceVariant}>
                {s.sub}
              </T>
              <Badge label="Rx • BP Control" tone="secondary" />
            </View>
          </View>
          {(['tl', 'tr', 'bl', 'br'] as const).map((c) => (
            <View key={c} style={[styles.corner, cornerPos[c]]} />
          ))}
        </View>
        <Row>
          <Button label="Snap" icon="camera" style={{ flex: 1 }} onPress={snap} />
          <Button label="Gallery" icon="photo_library" variant="neutral" style={{ flex: 1 }} onPress={snap} />
        </Row>
      </Card>

      <UserMessage tag={s.tag}>What is this medicine and can Mrs. Lan take it tonight?</UserMessage>
      <AiMessage tag="Safe">
        <T>
          This is <T variant="labelLg">{s.name}</T> {s.answer}
        </T>
        <Card tone="low" padding={space.sm}>
          <Row style={{ justifyContent: 'space-around' }}>
            <View>
              <T variant="labelSm" color={colors.onSurfaceVariant}>
                Dosage
              </T>
              <T variant="labelMd">{s.dose}</T>
            </View>
            <View>
              <T variant="labelSm" color={colors.onSurfaceVariant}>
                Take with
              </T>
              <T variant="labelMd">{s.withFood}</T>
            </View>
          </Row>
        </Card>
        <View style={{ gap: space.sm }}>
          <Button
            label={scheduled ? 'Added to schedule' : 'Add to schedule'}
            icon={scheduled ? 'check' : undefined}
            variant="tonal"
            block
            onPress={() => setScheduled(true)}
          />
          <Button
            label={order === 'done' ? 'Ordered • 45m' : 'Order refill (85k₫)'}
            block
            disabled={order === 'done'}
            onPress={() => setOrder('confirm')}
          />
        </View>
      </AiMessage>

      {followUps.map((q, n) => (
        <View key={n} style={{ gap: space.md }}>
          <UserMessage>{q}</UserMessage>
          <AiMessage>
            <T>Checked against Mrs. Lan’s care plan: take with a full glass of water after food, and avoid grapefruit juice.</T>
          </AiMessage>
        </View>
      ))}

      <Disclaimer>{DISCLAIMER}</Disclaimer>

      <Sheet visible={order === 'confirm'} onClose={() => setOrder('idle')} title="Confirm Long Chau order">
        <T color={colors.onSurfaceVariant}>Order {s.name} (30 tablets) for Mrs. Lan at 85,000₫? Delivery ETA 45 minutes.</T>
        <Row>
          <Button label="Cancel" variant="neutral" style={{ flex: 1 }} onPress={() => setOrder('idle')} />
          <Button label="Confirm order" style={{ flex: 1 }} onPress={() => setOrder('done')} />
        </Row>
      </Sheet>
      {sheet}
    </AiShell>
  );
}

const cornerPos = {
  tl: { top: 12, left: 12, borderTopWidth: 3, borderLeftWidth: 3 },
  tr: { top: 12, right: 12, borderTopWidth: 3, borderRightWidth: 3 },
  bl: { bottom: 12, left: 12, borderBottomWidth: 3, borderLeftWidth: 3 },
  br: { bottom: 12, right: 12, borderBottomWidth: 3, borderRightWidth: 3 },
};

const styles = StyleSheet.create({
  viewfinder: {
    height: 150,
    borderRadius: radius.md,
    backgroundColor: colors.onSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  box: {
    width: '70%',
    height: 96,
    flexDirection: 'row',
    borderRadius: radius.base,
    overflow: 'hidden',
    backgroundColor: colors.surfaceLowest,
  },
  boxStripe: { width: 40, backgroundColor: colors.primaryContainer },
  corner: { position: 'absolute', width: 18, height: 18, borderColor: colors.inversePrimary },
});
