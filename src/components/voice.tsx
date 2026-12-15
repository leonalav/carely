import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Linking, Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Button, Sheet } from '@/components/ui';
import { useAiConfig } from '@/lib/ai';
import { useVoiceInput, type VoiceStatus } from '@/lib/use-voice-input';
import { colors, radius, space } from '@/theme/tokens';

const BARS = 28;

/** Live level bars: the newest level on the right, scrolling left. */
export function Waveform({ level, active, color = colors.primary, height = 40 }: { level: number; active: boolean; color?: string; height?: number }) {
  const [hist, setHist] = useState<number[]>(() => Array(BARS).fill(0));
  const latest = useRef(level);
  useEffect(() => {
    latest.current = level;
  }, [level]);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setHist((h) => [...h.slice(1), latest.current]), 80);
    return () => {
      clearInterval(id);
      setHist(Array(BARS).fill(0));
    };
  }, [active]);
  return (
    <View style={[styles.wave, { height }]} accessibilityElementsHidden>
      {hist.map((l, i) => (
        <View key={i} style={{ width: 4, borderRadius: 2, backgroundColor: color, opacity: 0.35 + l * 0.65, height: Math.max(4, l * height) }} />
      ))}
    </View>
  );
}

/** Big round mic button that swells with the voice level. */
export function MicButton({
  status,
  level,
  onPress,
  size = 96,
}: {
  status: VoiceStatus;
  level: number;
  onPress: () => void;
  size?: number;
}) {
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    Animated.spring(scale, { toValue: 1 + level * 0.35, useNativeDriver: true, speed: 40, bounciness: 0 }).start();
  }, [level, scale]);
  const recording = status === 'recording';
  return (
    <View style={{ width: size * 1.5, height: size * 1.5, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={[
          styles.halo,
          { width: size, height: size, borderRadius: size / 2, opacity: recording ? 0.35 : 0, transform: [{ scale }] },
        ]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={recording ? 'Stop and send' : 'Tap to speak'}
        onPress={onPress}
        disabled={status === 'transcribing'}
        style={[
          styles.mic,
          { width: size, height: size, borderRadius: size / 2, backgroundColor: recording ? colors.error : colors.primary },
        ]}>
        {status === 'transcribing' ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <Icon name={recording ? 'stop' : 'mic'} size={size * 0.42} color={colors.onPrimary} />
        )}
      </Pressable>
    </View>
  );
}

export function voiceHint(status: VoiceStatus, vi = false) {
  if (status === 'recording') return vi ? 'Đang nghe… nói xong sẽ tự gửi' : 'Listening… stops when you pause';
  if (status === 'transcribing') return vi ? 'Đang chuyển thành chữ…' : 'Turning speech into text…';
  return vi ? 'Chạm vào micro để nói' : 'Tap the mic and speak';
}

/** Shown when microphone or camera access was refused. */
export function PermissionNote({ what }: { what: 'microphone' | 'camera' }) {
  return (
    <View style={styles.note}>
      <T variant="labelMd" color={colors.onErrorContainer}>
        Carely needs {what} access for this. Allow it in your phone’s Settings, then try again.
      </T>
      <Button label="Open Settings" icon="settings" variant="outline" small onPress={() => Linking.openSettings()} />
    </View>
  );
}

export function AiSetupNote() {
  return (
    <View style={styles.note}>
      <T variant="labelMd" color={colors.onErrorContainer}>
        No AI endpoint is set up, so speech and camera text can’t be read yet. Add one in Family → Settings → AI connection, or in .env.local.
      </T>
    </View>
  );
}

/**
 * Bottom sheet that starts listening as soon as it opens, shows a live waveform,
 * and hands the transcript to `onResult`.
 */
export function VoiceSheet({
  visible,
  onClose,
  onResult,
  title = 'Speak to Carely',
  language,
  large,
}: {
  visible: boolean;
  onClose: () => void;
  onResult: (text: string) => void;
  title?: string;
  language?: 'vi' | 'en';
  large?: boolean;
}) {
  const { configured } = useAiConfig();
  const voice = useVoiceInput({
    language,
    onText: (t) => {
      onResult(t);
      onClose();
    },
  });
  const { start, cancel, status } = voice;

  useEffect(() => {
    if (visible && configured) start();
  }, [visible, configured, start]);

  const close = () => {
    if (status === 'recording') cancel();
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={close} title={title} large={large}>
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <MicButton status={status} level={voice.level} onPress={status === 'recording' ? voice.stop : start} />
        <Waveform level={voice.level} active={status === 'recording'} />
        <T variant={large ? 'bodyLg' : 'bodyMd'} color={colors.onSurfaceVariant} center>
          {voiceHint(status, language === 'vi')}
        </T>
        {voice.error ? (
          <T variant="labelMd" color={colors.error} center>
            {voice.error}
          </T>
        ) : null}
      </View>
      {!configured ? <AiSetupNote /> : null}
      {status === 'denied' ? <PermissionNote what="microphone" /> : null}
      {status === 'recording' ? <Button label="Done speaking" icon="send" block large={large} onPress={voice.stop} /> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  wave: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  halo: { position: 'absolute', backgroundColor: colors.error },
  mic: { alignItems: 'center', justifyContent: 'center' },
  note: { gap: space.sm, padding: space.md, borderRadius: radius.md, backgroundColor: colors.errorContainer },
});
