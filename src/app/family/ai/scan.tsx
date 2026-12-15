import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';

import { AiHeader, AiMessage, AiShell, UserMessage } from '@/components/ai-shell';
import { Icon } from '@/components/icon';
import { LensScanner, type LensResult } from '@/components/lens-scanner';
import { T } from '@/components/text';
import { Badge, Button, Card, Disclaimer, HelpButton, Row, Sheet, useInfoSheet } from '@/components/ui';
import { DISCLAIMER } from '@/data/mock';
import { askCarely, useAiConfig } from '@/lib/ai';
import { colors, radius, space } from '@/theme/tokens';

/** Mrs. Lan's own prescriptions, so a scan can be matched to her schedule. */
const known = [
  {
    match: /amlodipin/i,
    name: 'Amlodipine 5mg',
    answer: 'for blood pressure control. It matches Mrs. Lan’s Cho Ray prescription and has no interactions with her Metformin 500mg.',
    dose: '1 tab • 07:00 PM',
    withFood: 'After dinner',
  },
  {
    match: /metformin|glucophage/i,
    name: 'Metformin 500mg',
    answer: 'for blood sugar management. Mrs. Lan takes 1 tablet at 08:00 AM and 06:00 PM with meals.',
    dose: '1 tab • 08:00 / 18:00',
    withFood: 'With meals',
  },
];

type Turn = { q: string; a: string | null };

/** "Carely AI — Medication Look-Up": real camera with Lens-style text selection. */
export default function MedLookup() {
  const params = useLocalSearchParams<{ open?: string }>();
  const { configured } = useAiConfig();
  const [scanning, setScanning] = useState(params.open === '1');
  const [scan, setScan] = useState<LensResult | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [scheduled, setScheduled] = useState(false);
  const [order, setOrder] = useState<'idle' | 'confirm' | 'done'>('idle');
  const [info, sheet] = useInfoSheet();
  const med = scan ? known.find((k) => k.match.test(`${scan.value} ${scan.text}`)) : undefined;

  /** Ask the AI, keeping the scan and earlier turns as context. */
  const ask = async (q: string, base: Turn[], r: LensResult | null = scan) => {
    const next = [...base, { q, a: null }];
    setTurns(next);
    let a: string;
    if (configured && r && !r.demo) {
      try {
        const history = next.flatMap((t, i) => [
          { role: 'user' as const, content: i === 0 ? `[Camera scan of a medicine label. Selected text: "${r.text}". Fields: ${JSON.stringify(r.fields)}]\n${t.q}` : t.q },
          ...(t.a ? [{ role: 'assistant' as const, content: t.a }] : []),
        ]);
        a = await askCarely(history);
      } catch (e) {
        a = `Sorry, I couldn’t reach Carely AI (${(e as Error).message}).`;
      }
    } else {
      const m = r ? known.find((k) => k.match.test(`${r.value} ${r.text}`)) : undefined;
      a = m
        ? `This is ${m.name} ${m.answer}`
        : 'Checked against Mrs. Lan’s care plan: take with a full glass of water after food, and avoid grapefruit juice.';
    }
    setTurns((cur) => cur.map((t, i) => (i === next.length - 1 ? { ...t, a } : t)));
  };

  const onScanned = (r: LensResult) => {
    setScanning(false);
    setScan(r);
    setScheduled(false);
    setOrder('idle');
    ask(`What is ${r.value || 'this medicine'} and can Mrs. Lan take it tonight?`, [], r);
  };

  return (
    <AiShell
      active="scan"
      placeholder="Ask about this pill..."
      onSend={(q) => ask(q, turns)}
      onCamera={() => setScanning(true)}
      header={
        <AiHeader
          back
          title="Pill scanner"
          right={
            <HelpButton
              compact
              onPress={() =>
                info(
                  'How scanning works',
                  `Point the camera at the box or blister pack. Carely reads the text live, draws a box around each line and auto-selects the medicine name. Tap boxes to change the selection. ${DISCLAIMER}`,
                )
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
          {scan ? <Badge label={med ? 'Matched Rx' : scan.demo ? 'Demo' : 'Read'} icon="check_circle" tone={med ? 'success' : 'secondary'} /> : null}
        </Row>
        {scan?.photoUri ? (
          <Image source={{ uri: scan.photoUri }} style={styles.photo} accessibilityLabel={`Photo of ${scan.value}`} />
        ) : (
          <View style={styles.empty}>
            <Icon name="document_scanner" size={40} color={colors.inversePrimary} />
            <T variant="labelMd" color={colors.surfaceLowest} center>
              Scan a pill box, blister pack or prescription
            </T>
          </View>
        )}
        {scan ? (
          <View style={styles.selection}>
            <Icon name="text_fields" size={16} color={colors.primary} />
            <T variant="labelMd" style={{ flex: 1 }} numberOfLines={2}>
              {scan.text || scan.value}
            </T>
          </View>
        ) : null}
        <Button label={scan ? 'Scan another' : 'Open camera'} icon="photo_camera" block onPress={() => setScanning(true)} />
        {!configured ? (
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            Live text reading needs an AI endpoint (Family → Settings → AI connection). Without one you can still open the camera and use a demo result.
          </T>
        ) : null}
      </Card>

      {turns.map((t, n) => (
        <View key={n} style={{ gap: space.md }}>
          <UserMessage tag={n === 0 && scan ? `Photo • ${scan.value}` : undefined}>{t.q}</UserMessage>
          <AiMessage tag={n === 0 && med ? 'Safe' : undefined}>
            {t.a === null ? (
              <Row gap={space.sm}>
                <ActivityIndicator color={colors.primary} />
                <T color={colors.onSurfaceVariant}>Checking Mrs. Lan’s prescriptions…</T>
              </Row>
            ) : (
              <T>{t.a}</T>
            )}
            {n === 0 && t.a !== null && med ? (
              <>
                <Card tone="low" padding={space.sm}>
                  <Row style={{ justifyContent: 'space-around' }}>
                    <View>
                      <T variant="labelSm" color={colors.onSurfaceVariant}>
                        Dosage
                      </T>
                      <T variant="labelMd">{med.dose}</T>
                    </View>
                    <View>
                      <T variant="labelSm" color={colors.onSurfaceVariant}>
                        Take with
                      </T>
                      <T variant="labelMd">{med.withFood}</T>
                    </View>
                  </Row>
                </Card>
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
              </>
            ) : null}
          </AiMessage>
        </View>
      ))}

      <Disclaimer>{DISCLAIMER}</Disclaimer>

      <LensScanner visible={scanning} mode="medicine" onClose={() => setScanning(false)} onDone={onScanned} />

      <Sheet visible={order === 'confirm'} onClose={() => setOrder('idle')} title="Confirm Long Chau order">
        <T color={colors.onSurfaceVariant}>Order {med?.name ?? scan?.value} (30 tablets) for Mrs. Lan at 85,000₫? Delivery ETA 45 minutes.</T>
        <Row>
          <Button label="Cancel" variant="neutral" style={{ flex: 1 }} onPress={() => setOrder('idle')} />
          <Button label="Confirm order" style={{ flex: 1 }} onPress={() => setOrder('done')} />
        </Row>
      </Sheet>
      {sheet}
    </AiShell>
  );
}

const styles = StyleSheet.create({
  photo: { height: 180, borderRadius: radius.md, backgroundColor: colors.onSurface },
  empty: {
    height: 150,
    borderRadius: radius.md,
    backgroundColor: colors.onSurface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    padding: space.md,
  },
  selection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    padding: space.sm,
    borderRadius: radius.base,
    backgroundColor: 'rgba(126,217,162,0.35)',
  },
});
