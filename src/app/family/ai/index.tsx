import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AiHeader, AiMessage, AiShell, UserMessage } from '@/components/ai-shell';
import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Avatar, Badge, Button, Card, ChipGroup, Chip, Disclaimer, HelpButton, Row, useInfoSheet } from '@/components/ui';
import { useElder } from '@/data/elder-context';
import { DISCLAIMER } from '@/data/mock';
import { VoiceSheet } from '@/components/voice';
import { stopSpeaking } from '@/lib/speech';
import { useCarelyChat } from '@/lib/use-carely-chat';
import { colors, radius, space } from '@/theme/tokens';

/** "Carely AI — Healthcare Agent" home. */
export default function CarelyAgent() {
  const { active } = useElder();
  const [info, sheet] = useInfoSheet();
  const [voice, setVoice] = useState(false);
  const [handsFree, setHandsFree] = useState(false);
  const [refill, setRefill] = useState<'idle' | 'ordered'>('idle');
  const { turns, ask } = useCarelyChat('family');

  return (
    <AiShell
      onSend={ask}
      header={
        <AiHeader
          title="Carely AI"
          right={
            <Row gap={space.xs}>
              <Button label="Carely" icon="carely" variant="outline" small onPress={() => router.dismissTo('/family')} />
              <HelpButton compact onPress={() => info('Carely AI', `Ask about vitals, medicines, bookings or visits. ${DISCLAIMER}`)} />
            </Row>
          }
        />
      }>
      {handsFree ? (
        <Card tone="primary">
          <Row>
            <Icon name="graphic_eq" size={28} color={colors.onPrimary} />
            <View style={{ flex: 1 }}>
              <T variant="labelMd" color={colors.onPrimary}>
                Voice agent on • English / Tiếng Việt
              </T>
              <T variant="labelSm" color={colors.onPrimary}>
                Answers are read aloud. Try “Order Mrs. Lan’s meds” or “Book Minh Anh”
              </T>
            </View>
          </Row>
          <Row>
            <Button label="Speak again" icon="mic" variant="inverse" small onPress={() => setVoice(true)} />
            <Button
              label="End voice"
              variant="tonal"
              small
              onPress={() => {
                stopSpeaking();
                setHandsFree(false);
              }}
            />
          </Row>
        </Card>
      ) : null}

      <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.sm }}>
        <View style={styles.orb}>
          <Icon name="auto_awesome" size={36} color={colors.onPrimary} />
        </View>
        <T variant="headlineMd" center>
          Good morning, Minh
        </T>
        <T color={colors.onSurfaceVariant} center>
          {active.shortName.split(' (')[0]}’s vitals are steady today. How can I help with her care?
        </T>
        <View style={styles.contextPill}>
          <Avatar source={active.photo} initials="L" size={24} />
          <T variant="labelSm">
            {active.shortName.split(' (')[0]} • {active.vitals.bp} • 3 tabs
          </T>
        </View>
      </View>

      <Row style={{ alignItems: 'stretch' }}>
        <Card href="/family/ai/scan?open=1" style={{ flex: 1 }}>
          <Icon name="photo_camera" color={colors.primary} />
          <T variant="titleMd">Scan medicine</T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            Camera look-up
          </T>
        </Card>
        <Card
          onPress={() => {
            setHandsFree(true);
            setVoice(true);
          }}
          style={{ flex: 1 }}>
          <Icon name="graphic_eq" color={colors.primary} />
          <T variant="titleMd">Voice agent</T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            Hands-free care
          </T>
        </Card>
      </Row>

      <Card tone="low">
        <Row style={{ justifyContent: 'space-between' }}>
          <Badge label="Refill suggestion" icon="medication" tone="warning" />
          <T variant="mono">85,000₫</T>
        </Row>
        <T>Mrs. Lan has 3 Amlodipine 5mg tablets left. Order a 30-tab refill from Long Chau?</T>
        <Row>
          {refill === 'ordered' ? (
            <Badge label="Ordered • 45m" icon="check_circle" />
          ) : (
            <Button label="Order refill" small onPress={() => setRefill('ordered')} />
          )}
          <Button label="Ask agent" variant="text" small href="/family/ai/chat" />
        </Row>
      </Card>

      <T variant="labelSm" color={colors.onSurfaceVariant}>
        Try asking Carely AI
      </T>
      <ChipGroup>
        {['7-day BP & sugar', 'Book Minh Anh', 'Yesterday’s visit'].map((p) => (
          <Chip key={p} label={p} icon="auto_awesome" onPress={() => ask(p)} />
        ))}
      </ChipGroup>

      {turns.map((t, i) => (
        <View key={i} style={{ gap: space.sm }}>
          <UserMessage>{t.q}</UserMessage>
          <AiMessage tag={t.live ? 'Carely AI' : 'Demo'}>
            {t.a === null ? <ActivityIndicator color={colors.primary} style={{ alignSelf: 'flex-start' }} /> : <T>{t.a}</T>}
          </AiMessage>
        </View>
      ))}
      {turns.length ? (
        <Pressable onPress={() => router.push('/family/ai/chat')}>
          <T variant="labelMd" color={colors.primary} center>
            Open full conversation →
          </T>
        </Pressable>
      ) : null}

      <Disclaimer>{DISCLAIMER}</Disclaimer>
      <VoiceSheet visible={voice} onClose={() => setVoice(false)} onResult={(q) => ask(q, { speakReply: true })} title="Voice agent" />
      {sheet}
    </AiShell>
  );
}

const styles = StyleSheet.create({
  orb: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 6,
    borderColor: colors.secondaryContainer,
  },
  contextPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingRight: space.sm,
    padding: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
  },
});
