import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Button, Card, HelpButton, IconTile, Row, SectionHeader, Screen, TopBar, useInfoSheet } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

const prompts = [
  { say: '“Gọi con trai Minh”', icon: 'video_call', reply: 'Đang gọi video cho con trai Minh…' },
  { say: '“Mấy giờ Minh Anh tới?”', icon: 'schedule', reply: 'Minh Anh sẽ tới lúc 9 giờ sáng nay ạ.' },
  { say: '“Đọc tin nhắn gia đình”', icon: 'chat', reply: 'Minh nhắn: “Mẹ ơi, Chủ nhật này cả nhà về thăm mẹ nhé!”' },
];

const audio = [
  { id: 'vov', icon: 'radio', title: 'VOV Morning News', sub: 'Clear Vietnamese radio' },
  { id: 'zen', icon: 'spa', title: 'Buddhist Meditation', sub: '15 min peaceful chant' },
  { id: 'tcs', icon: 'music_note', title: 'Trinh Cong Son Classics', sub: 'Soft acoustic playlist' },
];

/** "Elderly Voice Assistant". Speech is simulated for the demo. */
export default function VoiceAssistant() {
  const [info, sheet] = useInfoSheet(true);
  const [listening, setListening] = useState(false);
  const [asked, setAsked] = useState('“Nhắc tôi uống thuốc buổi tối lúc 7 giờ.”');
  const [reply, setReply] = useState('“Vâng ạ, tôi đã đặt nhắc nhở uống thuốc huyết áp lúc 19:00 tối nay cho bà Lan.”');
  const [playing, setPlaying] = useState<string | null>(null);

  const listen = () => {
    if (listening) return;
    setListening(true);
    setTimeout(() => {
      setListening(false);
      setAsked('“Hôm nay trời thế nào?”');
      setReply('“Hôm nay TP.HCM nắng nhẹ, 31 độ. Bà nhớ uống đủ nước nhé.”');
    }, 1800);
  };

  return (
    <Screen
      large
      header={
        <TopBar
          large
          back="/elderly"
          title="Voice & Listen"
          subtitle="Southern Vietnamese ready"
          actions={<HelpButton large onPress={() => info('Help', 'Tap the big microphone and speak slowly. Carely answers in Vietnamese and can read replies aloud.')} />}
        />
      }>
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tap to speak"
          onPress={listen}
          style={[styles.mic, listening && { backgroundColor: colors.primaryContainer, borderColor: colors.inversePrimary }]}>
          <Icon name={listening ? 'graphic_eq' : 'mic'} size={64} color={colors.onPrimary} />
        </Pressable>
        <T variant="headlineMd" center>
          {listening ? 'Listening…' : 'Tap to speak'}
        </T>
        <T variant="bodyLg" color={colors.onSurfaceVariant} center>
          Speak naturally. Carely listens at your pace.
        </T>
      </View>

      <Card highlight>
        <Row gap={space.sm}>
          <Icon name="record_voice_over" color={colors.primary} />
          <T variant="labelLg" style={{ flex: 1 }}>
            Mrs. Lan asked
          </T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            Just now
          </T>
        </Row>
        <T variant="bodyLg">{asked}</T>
        <View style={styles.reply}>
          <T variant="bodyLg" color={colors.onSecondaryContainer}>
            {reply}
          </T>
        </View>
        <Button large block icon="volume_up" variant="tonal" label="Read reply aloud" onPress={() => info('Reading aloud', reply)} />
      </Card>

      <SectionHeader large title="Try saying or tapping" />
      {prompts.map((p) => (
        <Pressable
          key={p.say}
          accessibilityRole="button"
          onPress={() => {
            setAsked(p.say);
            setReply(`“${p.reply}”`);
          }}
          style={({ pressed }) => [styles.prompt, pressed && { backgroundColor: colors.surfaceHigh }]}>
          <T variant="titleMd" style={{ flex: 1 }}>
            {p.say}
          </T>
          <Icon name={p.icon} size={28} color={colors.primary} />
        </Pressable>
      ))}

      <SectionHeader large title="Radio & calm audio" />
      {audio.map((a) => {
        const on = playing === a.id;
        return (
          <Card key={a.id} highlight={on}>
            <Row>
              <IconTile name={a.icon} />
              <View style={{ flex: 1 }}>
                <T variant="titleMd">{a.title}</T>
                <T color={colors.onSurfaceVariant}>{a.sub}</T>
              </View>
            </Row>
            <Button
              large
              block
              variant={on ? 'tonal' : 'primary'}
              icon={on ? 'pause' : 'play_arrow'}
              label={on ? 'Playing' : 'Play'}
              onPress={() => setPlaying(on ? null : a.id)}
            />
          </Card>
        );
      })}
      {sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  mic: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 10,
    borderColor: colors.secondaryContainer,
  },
  reply: { padding: space.md, borderRadius: radius.md, backgroundColor: colors.secondaryContainer },
  prompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 64,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
  },
});
