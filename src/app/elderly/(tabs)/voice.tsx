import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Button, Card, HelpButton, IconTile, Row, SectionHeader, Screen, TopBar, useInfoSheet } from '@/components/ui';
import { AiSetupNote, MicButton, PermissionNote, Waveform } from '@/components/voice';
import { useAiConfig } from '@/lib/ai';
import { speak, stopSpeaking } from '@/lib/speech';
import { useCarelyChat } from '@/lib/use-carely-chat';
import { useVoiceInput } from '@/lib/use-voice-input';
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

const noSeed: { q: string; a: string }[] = [];
/** Demo answers when no AI endpoint is set up. */
const elderFallback = (q: string) =>
  prompts.find((p) => p.say.includes(q))?.reply ?? 'Dạ, bà ơi, Carely chưa kết nối được trợ lý AI. Con trai Minh sẽ cài đặt giúp bà nhé.';

/** "Elderly Voice Assistant": speak in Vietnamese, Carely answers and reads the reply aloud. */
export default function VoiceAssistant() {
  const params = useLocalSearchParams<{ listen?: string }>();
  const [info, sheet] = useInfoSheet(true);
  const { configured } = useAiConfig();
  const { turns, ask } = useCarelyChat('elder', noSeed, elderFallback);
  const [playing, setPlaying] = useState<string | null>(null);
  const voice = useVoiceInput({ language: 'vi', onText: (t) => ask(t, { speakReply: true }) });
  const { start } = voice;

  const last = turns[turns.length - 1];
  const asked = last ? `“${last.q}”` : '“Nhắc tôi uống thuốc buổi tối lúc 7 giờ.”';
  const reply = last ? (last.a ? `“${last.a}”` : null) : '“Vâng ạ, tôi đã đặt nhắc nhở uống thuốc huyết áp lúc 19:00 tối nay cho bà Lan.”';
  const listening = voice.status === 'recording';

  // Opened from "Tap to speak" on Home: start listening straight away.
  useEffect(() => {
    if (params.listen === '1' && configured) start();
  }, [params.listen, configured, start]);
  useEffect(() => stopSpeaking, []);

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
        <MicButton size={124} status={voice.status} level={voice.level} onPress={listening ? voice.stop : start} />
        <Waveform level={voice.level} active={listening} height={48} />
        <T variant="headlineMd" center>
          {listening ? 'Đang nghe…' : voice.status === 'transcribing' ? 'Đợi một chút…' : 'Tap to speak'}
        </T>
        <T variant="bodyLg" color={colors.onSurfaceVariant} center>
          {listening ? 'Bà cứ nói, nói xong Carely sẽ tự trả lời.' : 'Speak naturally. Carely listens at your pace.'}
        </T>
        {voice.error ? (
          <T variant="bodyMd" color={colors.error} center>
            {voice.error}
          </T>
        ) : null}
      </View>
      {!configured ? <AiSetupNote /> : null}
      {voice.status === 'denied' ? <PermissionNote what="microphone" /> : null}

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
          {reply ? (
            <T variant="bodyLg" color={colors.onSecondaryContainer}>
              {reply}
            </T>
          ) : (
            <ActivityIndicator color={colors.primary} />
          )}
        </View>
        <Button large block icon="volume_up" variant="tonal" label="Read reply aloud" disabled={!reply} onPress={() => reply && speak(reply, { slow: true })} />
      </Card>

      <SectionHeader large title="Try saying or tapping" />
      {prompts.map((p) => (
        <Pressable
          key={p.say}
          accessibilityRole="button"
          onPress={() => ask(p.say.replace(/[“”]/g, ''), { speakReply: true })}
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
