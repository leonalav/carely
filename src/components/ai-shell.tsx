import { type Href, router, usePathname } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Button, Row } from '@/components/ui';
import { VoiceSheet } from '@/components/voice';
import { colors, radius, space, target, type } from '@/theme/tokens';

const threads: { icon: string; title: string; time: string; href: Href; day: 'Today' | 'Yesterday' }[] = [
  { icon: 'medication', title: 'Amlodipine 5mg refill', time: '08:42', href: '/family/ai/chat', day: 'Today' },
  { icon: 'monitoring', title: '7-day BP & sugar summary', time: '07:15', href: '/family/ai/chat', day: 'Today' },
  { icon: 'person_check', title: 'Book Minh Anh tomorrow', time: '19:20', href: '/family/ai/chat', day: 'Yesterday' },
  { icon: 'photo_camera', title: 'Medication look-up', time: '14:05', href: '/family/ai/scan', day: 'Yesterday' },
  { icon: 'dashboard_customize', title: 'All Carely AI cards', time: '', href: '/family/ai/artifacts', day: 'Yesterday' },
];

/**
 * Shared frame for the Carely AI screens: a 56px chat-history rail on the left,
 * an expandable history drawer, a header and a pill-shaped composer at the bottom.
 */
export function AiShell({
  header,
  children,
  onSend,
  placeholder = 'Ask Carely AI…',
  active,
  onCamera,
  tray,
  hasAttachments,
  onVoice,
}: {
  header: ReactNode;
  children: ReactNode;
  onSend: (text: string) => void;
  placeholder?: string;
  /** Which rail item is highlighted. */
  active?: 'chat' | 'scan';
  /** Camera button in the composer. Defaults to opening the medicine scanner. */
  onCamera?: () => void;
  /** Shown above the composer (pending attachments). */
  tray?: ReactNode;
  /** Allow sending with no text when something is attached. */
  hasAttachments?: boolean;
  /** Voice input result handler; defaults to sending it as a message. */
  onVoice?: (text: string) => void;
}) {
  const [drawer, setDrawer] = useState(false);
  const [voice, setVoice] = useState(false);
  const [text, setText] = useState('');
  const insets = useSafeAreaInsets();
  const pathname = usePathname();

  const send = () => {
    const t = text.trim();
    if (!t && !hasAttachments) return;
    onSend(t);
    setText('');
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.surface }}>
      <View style={[styles.rail, { paddingBottom: Math.max(insets.bottom, space.md) }]}>
        <View style={{ gap: space.sm, alignItems: 'center' }}>
          <RailButton icon="dock_to_right" label="Chat history" onPress={() => setDrawer(true)} />
          <RailButton icon="edit_square" label="New chat" onPress={() => router.navigate('/family/ai')} />
          <View style={styles.railDivider} />
          {threads.map((t, i) => (
            <RailButton
              key={t.title}
              icon={t.icon}
              label={t.title}
              selected={(active === 'chat' && i === 0) || (active === 'scan' && t.href === '/family/ai/scan')}
              onPress={() => (pathname === t.href ? null : router.push(t.href))}
            />
          ))}
        </View>
        <RailButton icon="carely" label="Back to Carely app" onPress={() => router.dismissTo('/family')} />
      </View>

      <View style={{ flex: 1, minWidth: 0 }}>
        {header}
        <ScrollView contentContainerStyle={{ padding: space.md, gap: space.md }} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
        <View style={[styles.composerWrap, { paddingBottom: Math.max(insets.bottom, space.md) }]}>
          {tray}
          <View style={styles.composer}>
            <Pressable accessibilityRole="button" accessibilityLabel="Open camera" onPress={onCamera ?? (() => router.push('/family/ai?camera=medicine'))} style={styles.composerIcon}>
              <Icon name="photo_camera" size={20} color={colors.primary} />
            </Pressable>
            <TextInput
              value={text}
              onChangeText={setText}
              onSubmitEditing={send}
              placeholder={placeholder}
              placeholderTextColor={colors.outline}
              returnKeyType="send"
              accessibilityLabel="Message Carely AI"
              style={styles.input}
            />
            {text.trim() || hasAttachments ? null : (
              <Pressable accessibilityRole="button" accessibilityLabel="Speak your question" onPress={() => setVoice(true)} style={styles.composerIcon}>
                <Icon name="mic" size={20} color={colors.primary} />
              </Pressable>
            )}
            <Pressable accessibilityRole="button" accessibilityLabel="Send" onPress={send} style={[styles.composerIcon, { backgroundColor: colors.primary }]}>
              <Icon name="arrow_upward" size={20} color={colors.onPrimary} />
            </Pressable>
          </View>
        </View>
      </View>

      <VoiceSheet visible={voice} onClose={() => setVoice(false)} onResult={onVoice ?? onSend} title="Ask Carely AI" />

      <Modal visible={drawer} transparent animationType="fade" onRequestClose={() => setDrawer(false)}>
        <Pressable style={styles.scrim} onPress={() => setDrawer(false)} accessibilityLabel="Close chat history" />
        <SafeAreaView edges={['top', 'bottom']} style={styles.drawer}>
          <View style={{ gap: space.md, flex: 1 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Row gap={space.xs}>
                <Icon name="history" size={18} color={colors.primary} />
                <T variant="titleMd">Chat history</T>
              </Row>
              <RailButton icon="close" label="Close" onPress={() => setDrawer(false)} />
            </Row>
            <Button
              label="New Carely AI chat"
              icon="edit_square"
              onPress={() => {
                setDrawer(false);
                router.navigate('/family/ai');
              }}
            />
            {(['Today', 'Yesterday'] as const).map((day) => (
              <View key={day} style={{ gap: space.xs }}>
                <T variant="labelSm" color={colors.onSurfaceVariant}>
                  {day}
                </T>
                {threads
                  .filter((t) => t.day === day)
                  .map((t) => (
                    <Pressable
                      key={t.title}
                      onPress={() => {
                        setDrawer(false);
                        if (pathname !== t.href) router.push(t.href);
                      }}
                      style={styles.thread}>
                      <T variant="labelMd" numberOfLines={1} style={{ flex: 1 }}>
                        {t.title}
                      </T>
                      <T variant="labelSm" color={colors.onSurfaceVariant}>
                        {t.time}
                      </T>
                    </Pressable>
                  ))}
              </View>
            ))}
          </View>
          <Button
            label="Back to Carely app"
            icon="carely"
            variant="outline"
            onPress={() => {
              setDrawer(false);
              router.dismissTo('/family');
            }}
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function RailButton({
  icon,
  label,
  onPress,
  selected,
  tone,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  selected?: boolean;
  tone?: boolean;
}) {
  const bg = selected ? colors.primary : tone ? colors.secondaryContainer : colors.surfaceLowest;
  const fg = selected ? colors.onPrimary : tone ? colors.onSecondaryContainer : colors.onSurfaceVariant;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.railButton, { backgroundColor: bg }, !selected && !tone && styles.outlined]}>
      <Icon name={icon} size={icon === 'carely' ? 28 : 20} color={fg} />
    </Pressable>
  );
}

/** The header used by the AI screens. */
export function AiHeader({ title, back, right, status }: { title: string; back?: boolean; right?: ReactNode; status?: ReactNode }) {
  return (
    <View style={styles.header}>
      <Row style={{ flex: 1, minWidth: 0 }}>
        {back ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to Carely AI"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/family/ai'))}
            style={[styles.railButton, { backgroundColor: colors.surfaceLow }]}>
            <Icon name="arrow_back" size={20} />
          </Pressable>
        ) : (
          <View style={[styles.railButton, { width: 36, height: 36, backgroundColor: colors.surfaceLowest }, styles.outlined]}>
            <Icon name="carely" size={24} />
          </View>
        )}
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="titleMd" numberOfLines={1}>
            {title}
          </T>
          {status ?? (
            <T variant="labelSm" color={colors.primary}>
              Synced with Carely
            </T>
          )}
        </View>
      </Row>
      {right}
    </View>
  );
}

/** A Carely AI message bubble. */
export function AiMessage({ children, tag }: { children: ReactNode; tag?: string }) {
  return (
    <View style={styles.aiMsg}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={space.xs}>
          <Icon name="carely" size={20} />
          <T variant="labelMd">Carely AI</T>
        </Row>
        {tag ? (
          <View style={styles.tag}>
            <T variant="labelSm" color={colors.onSecondaryContainer}>
              {tag}
            </T>
          </View>
        ) : null}
      </Row>
      {children}
    </View>
  );
}

export function UserMessage({ children, tag }: { children: string; tag?: string }) {
  return (
    <View style={styles.userMsg}>
      {tag ? (
        <T variant="labelSm" color={colors.primary}>
          {tag}
        </T>
      ) : null}
      <T>{children}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    width: 64,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: space.md,
    backgroundColor: colors.surfaceLow,
    borderRightWidth: 1,
    borderRightColor: colors.outlineVariant,
  },
  railButton: {
    width: target,
    height: target,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railDivider: { width: 24, height: 1, backgroundColor: colors.outlineVariant, marginVertical: space.xs },
  outlined: { borderWidth: 1, borderColor: colors.outlineVariant },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingTop: space.sm,
    paddingBottom: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  composerWrap: { paddingHorizontal: space.md, paddingTop: space.xs },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    padding: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
  },
  composerIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceLow,
  },
  input: { ...type.bodyMd, flex: 1, minWidth: 0, minHeight: 44, color: colors.onSurface, paddingHorizontal: space.xs },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  drawer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 280,
    padding: space.md,
    backgroundColor: colors.surfaceLowest,
    gap: space.md,
  },
  thread: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: target,
    paddingHorizontal: space.sm,
    borderRadius: radius.lg,
  },
  aiMsg: {
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
  },
  tag: {
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
  },
  userMsg: {
    alignSelf: 'flex-end',
    maxWidth: '88%',
    gap: 2,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceHigh,
  },
});
