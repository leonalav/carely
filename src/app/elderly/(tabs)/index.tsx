import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Avatar, Badge, Button, Card, Grid, HelpButton, Row, SectionHeader, Screen, Sheet, useInfoSheet } from '@/components/ui';
import { photos } from '@/data/mock';
import { speak } from '@/lib/speech';
import { colors, radius, space, targetLarge } from '@/theme/tokens';

const moods = [
  { key: 'great', label: 'Great', icon: 'sentiment_very_satisfied' },
  { key: 'good', label: 'Good', icon: 'sentiment_satisfied' },
  { key: 'okay', label: 'Okay', icon: 'sentiment_neutral' },
  { key: 'unwell', label: 'Unwell', icon: 'sentiment_dissatisfied' },
];

/** "Elderly Companion Home": big, simple, voice-first. */
export default function ElderlyHome() {
  const [info, sheet] = useInfoSheet(true);
  const [sos, setSos] = useState(false);
  const [taken, setTaken] = useState(false);
  const [mood, setMood] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);

  return (
    <Screen
      large
      header={
        <View style={styles.header}>
          <Avatar source={photos.lan} size={56} />
          <View style={{ flex: 1 }}>
            <T variant="labelMd" color={colors.onSurfaceVariant}>
              Family • Minh (Son)
            </T>
            <T variant="headlineMd" numberOfLines={1}>
              Hello, Mrs. Lan
            </T>
            <Badge label="Watch • Safe" icon="watch" />
          </View>
          <HelpButton large onPress={() => info('24/7 Carely Support', 'Tap any big button. Say “Help” or press SOS any time and your family will be called.')} />
        </View>
      }>
      <Pressable
        accessibilityRole="button"
        onPress={() => setSos(true)}
        style={({ pressed }) => [styles.sos, pressed && { opacity: 0.85 }]}>
        <Icon name="emergency_share" size={36} color={colors.onPrimary} />
        <View style={{ flex: 1 }}>
          <T variant="titleLg" color={colors.onPrimary}>
            Call for help (SOS)
          </T>
          <T variant="labelMd" color={colors.onPrimary}>
            Shares GPS with family & wearable
          </T>
        </View>
        <Icon name="arrow_forward" size={28} color={colors.onPrimary} />
      </Pressable>
      <View style={{ gap: space.sm }}>
        <Button large block label="Call my family" icon="video_call" variant="tonal" onPress={() => info('Calling Minh…', 'Video calling your son Minh. Hold the phone in front of you.')} />
        <Button large block label="Call caregiver" icon="support_agent" variant="tonal" onPress={() => info('Calling Minh Anh…', 'Calling your caregiver Minh Anh now.')} />
      </View>

      <Pressable accessibilityRole="button" onPress={() => router.navigate('/elderly/voice?listen=1')} style={({ pressed }) => [styles.voice, pressed && { opacity: 0.9 }]}>
        <View style={styles.mic}>
          <Icon name="mic" size={40} color={colors.onPrimary} />
        </View>
        <View style={{ flex: 1 }}>
          <T variant="titleLg">Tap to speak</T>
          <T variant="bodyMd" color={colors.onSurfaceVariant}>
            Vietnamese voice assistant & companion
          </T>
        </View>
        <Icon name="graphic_eq" size={32} color={colors.primary} />
      </Pressable>

      <SectionHeader large title="Today for you" action="All routines" onAction={() => info('Today’s routine', '08:00 Blood pressure pill\n09:00 Minh Anh arrives\n10:30 Clinic visit\n12:00 Lunch\n19:00 Evening pill')} />
      <Card highlight={!taken}>
        <Row gap={space.sm}>
          <Icon name="medication" size={28} color={colors.primary} />
          <T variant="labelMd" color={colors.primary}>
            08:00 AM • Voice reminder
          </T>
        </Row>
        <T variant="titleLg">Morning blood pressure pill</T>
        <T variant="bodyLg" color={colors.onSurfaceVariant}>
          1 tablet after breakfast with a full glass of warm water.
        </T>
        <View style={{ gap: space.sm }}>
          <Button large block label={taken ? 'Taken ✓' : 'I took it'} icon="check_circle" disabled={taken} onPress={() => setTaken(true)} />
          <Button large block label="Read aloud" icon="volume_up" variant="neutral" onPress={() => speak('Bà Lan ơi, đến giờ uống thuốc huyết áp rồi ạ. Bà uống một viên sau bữa sáng, với một ly nước ấm nhé.', { slow: true })} />
        </View>
      </Card>
      <Card tone="low">
        <Row>
          <Avatar source={photos.minhAnh} size={56} />
          <View style={{ flex: 1 }}>
            <T variant="titleMd">Minh Anh arrives 9:00 AM</T>
            <T color={colors.onSurfaceVariant}>Clinic escort at 10:30 AM</T>
          </View>
        </Row>
        <Button large label="Need help" variant="outline" block onPress={() => info('Help is on the way', 'We told Minh Anh you need help. She will call you in a moment.')} />
      </Card>

      <SectionHeader large title="Family board" action="Open album" onAction={() => router.navigate('/elderly/album')} />
      <Card>
        <Row>
          <Image source={photos.familyTet} style={styles.thumb} />
          <Image source={photos.minh} style={styles.thumb} />
        </Row>
        <Row>
          <View style={{ flex: 1 }}>
            <T variant="labelMd" color={colors.primary}>
              Voice note from Minh
            </T>
            <T variant="bodyLg">“Mom, we’re visiting this Sunday!”</T>
          </View>
          <Pressable accessibilityLabel={playing ? 'Pause' : 'Play'} onPress={() => setPlaying((p) => !p)} style={styles.play}>
            <Icon name={playing ? 'pause' : 'play_arrow'} size={32} color={colors.onPrimary} />
          </Pressable>
        </Row>
      </Card>

      <SectionHeader large title="Activities & care" />
      <Grid columns={2}>
        {[
          { icon: 'shopping_basket', title: 'Request help', sub: 'Groceries & errands', go: () => info('Request help', 'Tell Minh Anh what you need: groceries, medicine or a ride. She will bring it on her next visit.') },
          { icon: 'radio', title: 'Music & radio', sub: 'News, prayer & chat', go: () => router.navigate('/elderly/voice') },
          { icon: 'psychology', title: 'Brain games', sub: 'Memory & puzzles', go: () => router.push('/elderly/games') },
          { icon: 'self_improvement', title: 'Exercise', sub: 'Stretching videos', go: () => router.push('/elderly/games') },
        ].map((a) => (
          <Card key={a.title} onPress={a.go}>
            <Icon name={a.icon} size={32} color={colors.primary} />
            <T variant="titleMd">{a.title}</T>
            <T variant="labelMd" color={colors.onSurfaceVariant}>
              {a.sub}
            </T>
          </Card>
        ))}
      </Grid>

      <SectionHeader large title="How was yesterday’s visit?" />
      <Row gap={space.sm}>
        {moods.map((m) => {
          const on = mood === m.key;
          return (
            <Pressable
              key={m.key}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setMood(m.key)}
              style={[styles.mood, on && { backgroundColor: colors.secondaryContainer, borderColor: colors.primary }]}>
              <Icon name={m.icon} size={32} color={on ? colors.primary : colors.onSurfaceVariant} />
              <T variant="labelMd">{m.label}</T>
            </Pressable>
          );
        })}
      </Row>
      {mood ? (
        <T variant="bodyLg" color={colors.primary} center>
          Thank you! Your family can see this.
        </T>
      ) : null}

      <Button label="Switch role" variant="text" icon="swap_horiz" onPress={() => router.replace('/')} />

      <Sheet large visible={sos} onClose={() => setSos(false)} title="Calling for help">
        <T variant="bodyLg" color={colors.onSurfaceVariant}>
          Your location is being shared with Minh and Minh Anh. If no one answers in 30 seconds, Carely calls 115.
        </T>
        <Button large label="Call 115 now" icon="call" variant="danger" block onPress={() => setSos(false)} />
        <Button large label="I’m okay, cancel" variant="neutral" block onPress={() => setSos(false)} />
      </Sheet>
      {sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.page, paddingVertical: space.sm },
  sos: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.error,
  },
  voice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: colors.secondaryContainer,
  },
  mic: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  thumb: { flex: 1, height: 110, borderRadius: radius.md },
  play: { width: targetLarge, height: targetLarge, borderRadius: targetLarge / 2, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  mood: {
    flex: 1,
    minHeight: 84,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
  },
});
