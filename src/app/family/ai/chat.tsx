import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { AiHeader, AiMessage, AiShell, UserMessage } from '@/components/ai-shell';
import { T } from '@/components/text';
import { Avatar, Badge, Button, Card, Disclaimer, HelpButton, Row, Sheet, useInfoSheet } from '@/components/ui';
import { DISCLAIMER, photos } from '@/data/mock';
import { useCarelyChat } from '@/lib/use-carely-chat';
import { colors, space } from '@/theme/tokens';

const seed = [
  {
    q: 'How was Mrs. Lan’s blood pressure this week, and should I refill her Amlodipine?',
    a: 'Mrs. Lan’s 7-day blood pressure is steady at 122/78 mmHg with 95% adherence. She only has 3 tablets left, so I prepared a refill from Long Chau (85,000₫).',
  },
  { q: 'Also book Minh Anh for tomorrow morning 9 AM to 1 PM.', a: 'Minh Anh is free tomorrow 09:00–13:00. The 4h visit is 560,000₫; review and pay in Carely.' },
];

/** "Carely AI — Active Chat". */
export default function CarelyChat() {
  const [info, sheet] = useInfoSheet();
  const [confirm, setConfirm] = useState(false);
  const [ordered, setOrdered] = useState(false);
  const { turns: extra, ask } = useCarelyChat('family', seed);

  return (
    <AiShell
      active="chat"
      onSend={(q) => ask(q)}
      header={<AiHeader back title="Amlodipine 5mg" right={<HelpButton compact onPress={() => info('Carely AI', DISCLAIMER)} />} />}>
      <UserMessage>How was Mrs. Lan’s blood pressure this week, and should I refill her Amlodipine?</UserMessage>
      <AiMessage tag="Carely DB">
        <T>
          Mrs. Lan’s 7-day blood pressure is steady at <T variant="labelLg">122/78 mmHg</T> with <T variant="labelLg">95%</T> adherence.
          She only has 3 tablets left, so I prepared a refill.
        </T>
        <Row style={{ alignItems: 'stretch' }}>
          {[
            ['7d BP', '122/78'],
            ['Taken', '95%'],
            ['Stock', '3 tabs'],
          ].map(([k, v]) => (
            <Card key={k} tone="low" padding={space.sm} style={{ flex: 1 }}>
              <T variant="labelSm" color={colors.onSurfaceVariant}>
                {k}
              </T>
              <T variant="labelLg">{v}</T>
            </Card>
          ))}
        </Row>
        <Card highlight>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            Long Chau Pharmacy
          </T>
          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="titleMd" style={{ flex: 1 }}>
              Amlodipine 5mg (30 tabs)
            </T>
            <T variant="mono">85,000₫</T>
          </Row>
          <Row>
            {ordered ? (
              <Badge label="Ordered • 45m" icon="check_circle" />
            ) : (
              <Button label="Confirm order" small onPress={() => setConfirm(true)} />
            )}
            <Button label="View Rx" variant="text" small href="/family/vault" />
          </Row>
        </Card>
      </AiMessage>

      <UserMessage>Also book Minh Anh for tomorrow morning 9 AM to 1 PM.</UserMessage>
      <AiMessage tag="Carely Booking">
        <Row>
          <Avatar source={photos.minhAnh} size={44} />
          <View style={{ flex: 1 }}>
            <T variant="titleMd">Tran Minh Anh</T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              Tomorrow • 09:00–13:00
            </T>
          </View>
          <T variant="mono">560,000₫</T>
        </Row>
        <Button label="Review & pay in Carely" variant="tonal" href="/family/book" block />
      </AiMessage>

      {extra.map((t, i) => (
        <View key={i} style={{ gap: space.md }}>
          <UserMessage>{t.q}</UserMessage>
          <AiMessage tag={t.live ? 'Carely AI' : 'Demo'}>
            {t.a === null ? <ActivityIndicator color={colors.primary} style={{ alignSelf: 'flex-start' }} /> : <T>{t.a}</T>}
          </AiMessage>
        </View>
      ))}

      <Disclaimer>{DISCLAIMER}</Disclaimer>

      <Sheet visible={confirm} onClose={() => setConfirm(false)} title="Confirm Long Chau order">
        <T color={colors.onSurfaceVariant}>Order Amlodipine 5mg (30 tablets) for Mrs. Lan at 85,000₫? Delivery ETA 45 minutes.</T>
        <Row>
          <Button label="Cancel" variant="neutral" style={{ flex: 1 }} onPress={() => setConfirm(false)} />
          <Button
            label="Confirm order"
            style={{ flex: 1 }}
            onPress={() => {
              setOrdered(true);
              setConfirm(false);
            }}
          />
        </Row>
      </Sheet>
      {sheet}
    </AiShell>
  );
}
