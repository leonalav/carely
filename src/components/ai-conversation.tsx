import { router } from 'expo-router';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, StyleSheet, View } from 'react-native';

import type { Artifact, ArtifactAction } from '../../server/core/types';
import { AiHeader, AiMessage, AiShell, UserMessage } from '@/components/ai-shell';
import { ArtifactView } from '@/components/artifacts';
import { Icon } from '@/components/icon';
import { LensScanner, type LensResult } from '@/components/lens-scanner';
import { T } from '@/components/text';
import { Disclaimer, HelpButton, Row, useInfoSheet } from '@/components/ui';
import { VoiceSheet } from '@/components/voice';
import { DISCLAIMER } from '@/data/mock';
import { askAgent, type Attachment, type ChatTurn } from '@/lib/agent';
import type { ScanMode } from '@/lib/ai';
import { speak } from '@/lib/speech';
import { id, runArtifactAction, useSyncStatus } from '@/lib/store';
import { colors, radius, space } from '@/theme/tokens';

export const CAMERA_MODES: ScanMode[] = ['medicine', 'document', 'text'];
const modeLabel: Record<string, string> = { medicine: 'Medicine', document: 'Document', text: 'Text' };
const modeIcon: Record<string, string> = { medicine: 'medication', document: 'description', text: 'text_fields' };

/** "Live data • Carely server" / "Demo data on this phone". */
export function SyncLabel() {
  const s = useSyncStatus();
  const live = s.server === 'online';
  return (
    <Row gap={4}>
      <View style={[styles.syncDot, { backgroundColor: live ? colors.success : colors.outline }]} />
      <T variant="labelSm" color={live ? colors.primary : colors.onSurfaceVariant} numberOfLines={1}>
        {live ? `Live data • ${s.upstream ? 'AI model' : 'Carely server'}` : 'Demo data on this phone'}
      </T>
    </Row>
  );
}

/**
 * A Carely AI conversation: messages, camera attachments (Lens scans) and artifacts.
 * `empty` is shown before the first message. `prompt`/`camera` start a message or the camera.
 */
export function AiConversation({
  title = 'Carely AI',
  seed,
  empty,
  prompt,
  camera,
  back,
  handsFree: startHandsFree,
  headerRight,
}: {
  title?: string;
  seed?: () => ChatTurn[];
  empty?: (api: { ask: (text: string) => void; openCamera: (m: ScanMode) => void; startVoice: () => void }) => ReactNode;
  prompt?: string;
  camera?: ScanMode;
  back?: boolean;
  handsFree?: boolean;
  headerRight?: ReactNode;
}) {
  const [turns, setTurns] = useState<ChatTurn[]>(() => seed?.() ?? []);
  const [tray, setTray] = useState<Attachment[]>([]);
  const [scan, setScan] = useState<ScanMode | null>(camera ?? null);
  const [voice, setVoice] = useState(false);
  const [handsFree, setHandsFree] = useState(!!startHandsFree);
  const [info, sheet] = useInfoSheet();
  const turnsRef = useRef(turns);
  useEffect(() => {
    turnsRef.current = turns;
  }, [turns]);

  const send = useCallback(
    async (text: string, attachments: Attachment[] = []) => {
      const user: ChatTurn = { id: id('u'), role: 'user', text, attachments };
      const pending: ChatTurn = { id: id('a'), role: 'assistant', text: '', pending: true };
      const next = [...turnsRef.current, user];
      setTurns([...next, pending]);
      setTray([]);
      try {
        const r = await askAgent(next);
        setTurns((cur) => cur.map((t) => (t.id === pending.id ? { ...t, pending: false, text: r.text, artifacts: r.artifacts, mode: r.mode } : t)));
        if (handsFree) speak(r.text);
      } catch (e) {
        setTurns((cur) => cur.map((t) => (t.id === pending.id ? { ...t, pending: false, text: `Sorry, I couldn’t reach Carely AI. ${(e as Error).message}` } : t)));
      }
    },
    [handsFree],
  );

  // Start with a prompt (from a quick action on another screen).
  const started = useRef(false);
  useEffect(() => {
    if (prompt && !started.current) {
      started.current = true;
      send(prompt);
    }
  }, [prompt, send]);

  const onAction = useCallback(async (action: ArtifactAction, artifact: Artifact) => {
    if (action.intent === 'call') {
      Linking.openURL(`tel:${action.payload?.phone ?? ''}`).catch(() => {});
      return;
    }
    if (action.intent === 'open') {
      router.push(action.payload?.href);
      return;
    }
    const out = await runArtifactAction(action.intent, action.payload);
    setTurns((cur) => [
      ...cur,
      { id: id('a'), role: 'assistant', text: out.summary, artifacts: out.artifact ? [out.artifact] : [], mode: 'live' },
    ]);
    void artifact;
  }, []);

  const attach = (r: LensResult) => {
    setScan(null);
    setTray((t) => [...t, { id: id('att'), mode: r.mode === 'id-card' ? 'text' : (r.mode as Attachment['mode']), uri: r.photoUri, base64: r.base64, text: r.text, value: r.value, fields: r.fields }]);
  };

  const ask = (t: string) => send(t);
  const openCamera = (m: ScanMode) => setScan(m);
  const startVoice = () => {
    setHandsFree(true);
    setVoice(true);
  };

  return (
    <AiShell
      active={turns.length ? 'chat' : undefined}
      onSend={(t) => send(t, tray)}
      hasAttachments={tray.length > 0}
      onCamera={() => setScan('medicine')}
      placeholder={tray.length ? 'Ask about this…' : 'Ask Carely AI…'}
      tray={tray.length ? <Tray items={tray} onRemove={(rid) => setTray((t) => t.filter((x) => x.id !== rid))} /> : null}
      header={
        <AiHeader
          back={back}
          title={title}
          status={<SyncLabel />}
          right={
            <Row gap={space.xs}>
              {headerRight}
              <HelpButton
                compact
                onPress={() =>
                  info(
                    'Carely AI',
                    `Ask about vitals, medicines, visits, bookings or money. Answers come from the care circle’s shared data and show up as cards you can act on. Use the camera to attach a medicine, document or any text. ${DISCLAIMER}`,
                  )
                }
              />
            </Row>
          }
        />
      }>
      {handsFree ? (
        <Row style={styles.handsFree}>
          <Icon name="graphic_eq" size={18} color={colors.onPrimary} />
          <T variant="labelMd" color={colors.onPrimary} style={{ flex: 1 }}>
            Voice agent on: replies are read aloud
          </T>
          <Pressable onPress={() => setVoice(true)} hitSlop={8} accessibilityLabel="Speak again">
            <Icon name="mic" size={20} color={colors.onPrimary} />
          </Pressable>
          <Pressable onPress={() => setHandsFree(false)} hitSlop={8}>
            <T variant="labelMd" color={colors.inversePrimary}>
              Turn off
            </T>
          </Pressable>
        </Row>
      ) : null}

      {!turns.length && empty ? empty({ ask, openCamera, startVoice }) : null}

      {turns.map((t) =>
        t.role === 'user' ? (
          <View key={t.id} style={{ gap: space.xs, alignItems: 'flex-end' }}>
            {t.attachments?.map((a) => <AttachmentBubble key={a.id} a={a} />)}
            {t.text ? <UserMessage>{t.text}</UserMessage> : null}
          </View>
        ) : (
          <View key={t.id} style={{ gap: space.sm }}>
            <AiMessage tag={t.pending ? undefined : t.mode === 'live' ? 'From care data' : t.mode === 'offline' ? 'Care data' : 'Demo data'}>
              {t.pending ? (
                <Row gap={space.sm}>
                  <ActivityIndicator color={colors.primary} />
                  <T color={colors.onSurfaceVariant}>Checking the care circle’s data…</T>
                </Row>
              ) : (
                <T>{t.text}</T>
              )}
            </AiMessage>
            {t.artifacts?.map((a) => <ArtifactView key={a.id} artifact={a} onAction={onAction} />)}
          </View>
        ),
      )}

      {turns.length ? <Disclaimer>{DISCLAIMER}</Disclaimer> : null}

      <VoiceSheet visible={voice} onClose={() => setVoice(false)} onResult={(t) => send(t, tray)} title="Voice agent" />
      <LensScanner visible={scan !== null} mode={scan ?? 'medicine'} modes={CAMERA_MODES} useLabel="Attach" onClose={() => setScan(null)} onDone={attach} />
      {sheet}
    </AiShell>
  );
}

/** Pending attachments above the composer. */
function Tray({ items, onRemove }: { items: Attachment[]; onRemove: (id: string) => void }) {
  return (
    <Row gap={space.xs} style={{ flexWrap: 'wrap', paddingBottom: space.xs }}>
      {items.map((a) => (
        <View key={a.id} style={styles.chip}>
          {a.uri ? <Image source={{ uri: a.uri }} style={styles.chipImg} /> : <Icon name={modeIcon[a.mode]} size={18} color={colors.primary} />}
          <View style={{ maxWidth: 160 }}>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {modeLabel[a.mode]} scan
            </T>
            <T variant="labelMd" numberOfLines={1}>
              {a.value || a.text}
            </T>
          </View>
          <Pressable accessibilityLabel="Remove attachment" onPress={() => onRemove(a.id)} hitSlop={8}>
            <Icon name="close" size={16} color={colors.onSurfaceVariant} />
          </Pressable>
        </View>
      ))}
    </Row>
  );
}

/** A sent camera attachment in the user's side of the chat. */
function AttachmentBubble({ a }: { a: Attachment }) {
  return (
    <View style={styles.attach}>
      {a.uri ? (
        <Image source={{ uri: a.uri }} style={styles.attachImg} accessibilityLabel={`${modeLabel[a.mode]} photo`} />
      ) : (
        <View style={[styles.attachImg, { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceHigh }]}>
          <Icon name={modeIcon[a.mode]} size={28} color={colors.primary} />
        </View>
      )}
      <View style={{ padding: space.sm, gap: 2 }}>
        <Row gap={4}>
          <Icon name={modeIcon[a.mode]} size={14} color={colors.primary} />
          <T variant="labelSm" color={colors.primary}>
            {modeLabel[a.mode]} scan
          </T>
        </Row>
        <View style={styles.selected}>
          <T variant="labelMd">{a.value || a.text}</T>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  syncDot: { width: 7, height: 7, borderRadius: 4 },
  handsFree: { padding: space.sm + 2, borderRadius: radius.md, backgroundColor: colors.primary },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    padding: 4,
    paddingRight: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
  },
  chipImg: { width: 36, height: 36, borderRadius: radius.sm },
  attach: { width: 220, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.outlineVariant, backgroundColor: colors.surfaceLowest },
  attachImg: { width: '100%', height: 120 },
  selected: { alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, backgroundColor: 'rgba(126,217,162,0.45)' },
});
