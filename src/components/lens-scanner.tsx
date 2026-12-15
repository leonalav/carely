import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Button, Row } from '@/components/ui';
import { AiSetupNote, PermissionNote } from '@/components/voice';
import { AiError, detectText, useAiConfig, type ScanMode, type ScanResult, type TextBlock } from '@/lib/ai';
import { colors, radius, space } from '@/theme/tokens';

export type LensResult = {
  /** The answer for the mode: medicine name, 12-digit ID number or document title. */
  value: string;
  /** All selected text, in reading order. */
  text: string;
  fields: Record<string, string>;
  photoUri?: string;
  /** The analysed frame as a small JPEG (base64), for sending to the chat model. */
  base64?: string;
  mode: ScanMode;
  demo?: boolean;
};

type Frame = { uri: string; w: number; h: number };

const copy: Record<ScanMode, { title: string; tab: string; icon: string; hint: string; looking: string; demo: LensResult }> = {
  medicine: {
    title: 'Scan medicine',
    tab: 'Medicine',
    icon: 'medication',
    hint: 'Point at the name on the box or blister pack',
    looking: 'medicine name',
    demo: { mode: 'medicine', value: 'Amlodipine 5mg', text: 'AMLODIPINE 5mg', fields: { brand: 'STADA', quantity: '30 tablets' }, demo: true },
  },
  'id-card': {
    title: 'Scan CCCD',
    tab: 'ID card',
    icon: 'badge',
    hint: 'Fit the front of the ID card in the frame',
    looking: 'ID number',
    demo: { mode: 'id-card', value: '079154001234', text: '079154001234', fields: { name: 'NGUYỄN THỊ LAN' }, demo: true },
  },
  document: {
    title: 'Scan document',
    tab: 'Document',
    icon: 'description',
    hint: 'Hold steady over the page title',
    looking: 'title',
    demo: { mode: 'document', value: 'Cardiology discharge summary', text: 'DISCHARGE SUMMARY', fields: { category: 'Discharge' }, demo: true },
  },
  text: {
    title: 'Select text',
    tab: 'Any text',
    icon: 'text_fields',
    hint: 'Point at any printed text',
    looking: 'key line',
    demo: { mode: 'text', value: 'Uống sau bữa ăn tối', text: 'Uống sau bữa ăn tối', fields: { language: 'vi' }, demo: true },
  },
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Shrink a photo for upload; returns base64 JPEG. */
async function prepare(uri: string, w: number, h: number, longSide: number) {
  const ctx = ImageManipulator.manipulate(uri);
  if (Math.max(w, h) > longSide) ctx.resize(w >= h ? { width: longSide, height: null } : { width: null, height: longSide });
  const img = await ctx.renderAsync();
  const saved = await img.saveAsync({ base64: true, compress: 0.6, format: SaveFormat.JPEG });
  return saved.base64 ?? '';
}

/** Place a 0..1 image box on a view that shows the image with "cover" scaling. */
function place(b: TextBlock, f: Frame, W: number, H: number) {
  const s = Math.max(W / f.w, H / f.h);
  const ox = (W - f.w * s) / 2;
  const oy = (H - f.h * s) / 2;
  const pad = 3;
  return {
    left: ox + b.x * f.w * s - pad,
    top: oy + b.y * f.h * s - pad,
    width: b.w * f.w * s + pad * 2,
    height: b.h * f.h * s + pad * 2,
  };
}

function readingOrder(blocks: TextBlock[], idx: number[]) {
  return [...idx].sort((a, b) => {
    const A = blocks[a];
    const B = blocks[b];
    return Math.abs(A.y - B.y) < Math.min(A.h, B.h) * 0.6 ? A.x - B.x : A.y - B.y;
  });
}

/**
 * Full-screen camera with Google Lens style text selection.
 * While live it keeps sending frames to the AI endpoint and draws boxes around the text it reads.
 * When it finds what the mode is looking for it freezes on that frame and auto-selects the text.
 * Tap boxes to change the selection, then "Use".
 */
export function LensScanner(props: {
  visible: boolean;
  mode: ScanMode;
  /** Let the person switch between these modes (like Lens tabs). */
  modes?: ScanMode[];
  /** Label of the confirm button, e.g. "Attach". */
  useLabel?: string;
  onClose: () => void;
  onDone: (result: LensResult) => void;
}) {
  // Mount only while open, so every scan starts from a clean state.
  return props.visible ? <Scanner {...props} /> : null;
}

function Scanner({
  visible,
  mode: initialMode,
  modes,
  useLabel = 'Use',
  onClose,
  onDone,
}: {
  visible: boolean;
  mode: ScanMode;
  modes?: ScanMode[];
  useLabel?: string;
  onClose: () => void;
  onDone: (result: LensResult) => void;
}) {
  const [mode, setMode] = useState<ScanMode>(initialMode);
  const [frame64, setFrame64] = useState<string | undefined>(undefined);
  const [permission, requestPermission] = useCameraPermissions();
  const { configured } = useAiConfig();
  const cam = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  // Browsers usually only have the front (user) camera, so start there on web.
  const [facing, setFacing] = useState<CameraType>(Platform.OS === 'web' ? 'front' : 'back');
  const [torch, setTorch] = useState(false);
  const [phase, setPhase] = useState<'live' | 'reading' | 'frozen'>('live');
  const [frame, setFrame] = useState<Frame | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [size, setSize] = useState({ W: 0, H: 0 });
  const [copied, setCopied] = useState(false);
  const [round, setRound] = useState(0);
  const shooting = useRef(false);
  const c = copy[mode];

  // Ask for the camera as soon as the scanner opens (the phone shows its own prompt).
  useEffect(() => {
    if (visible && permission && !permission.granted && permission.canAskAgain) requestPermission();
  }, [visible, permission, requestPermission]);

  const take = useCallback(async (quality: number) => {
    // takePictureAsync must not overlap; wait for any frame already being taken.
    for (let i = 0; i < 40 && shooting.current; i++) await wait(50);
    shooting.current = true;
    try {
      const shot = await cam.current?.takePictureAsync({ quality, shutterSound: false });
      if (!shot) throw new Error('Camera not ready');
      return shot;
    } finally {
      shooting.current = false;
    }
  }, []);

  const show = useCallback((f: Frame, r: ScanResult) => {
    setFrame(f);
    setResult(r);
    setSelected(r.selected);
    setRound((n) => n + 1);
  }, []);

  // Live loop: one frame in flight at a time, as fast as the endpoint answers.
  useEffect(() => {
    if (!visible || phase !== 'live' || !ready || !configured || !permission?.granted) return;
    let alive = true;
    const ctrl = new AbortController();
    (async () => {
      await wait(400);
      while (alive) {
        try {
          setBusy(true);
          const shot = await take(0.5);
          if (!alive) break;
          const b64 = await prepare(shot.uri, shot.width, shot.height, 768);
          const r = await detectText(b64, mode, { signal: ctrl.signal });
          if (!alive) break;
          setError(null);
          setFrame64(b64);
          show({ uri: shot.uri, w: shot.width, h: shot.height }, r);
          if (r.value && r.selected.length) {
            // Found it: freeze on this exact frame so the boxes line up perfectly.
            setPhase('frozen');
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            break;
          }
        } catch (e) {
          if (!alive) break;
          setError(e instanceof AiError ? e.message : (e as Error).message);
          await wait(1500);
        } finally {
          if (alive) setBusy(false);
        }
        await wait(150);
      }
    })();
    return () => {
      alive = false;
      ctrl.abort();
      setBusy(false);
    };
  }, [visible, phase, ready, configured, permission?.granted, mode, take, show]);

  // Shutter: freeze now and read this frame at higher quality.
  const capture = async () => {
    if (phase !== 'live') return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setPhase('reading');
    try {
      const shot = await take(0.8);
      const f = { uri: shot.uri, w: shot.width, h: shot.height };
      setFrame(f);
      setResult(null);
      setSelected([]);
      if (!configured) {
        setPhase('frozen');
        return;
      }
      const b64 = await prepare(shot.uri, shot.width, shot.height, 1280);
      setFrame64(b64);
      const r = await detectText(b64, mode);
      show(f, r);
      setError(r.blocks.length ? null : 'No text found. Move closer and try again.');
      setPhase('frozen');
      if (r.selected.length) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      setError(e instanceof AiError ? e.message : (e as Error).message);
      setPhase('live');
    }
  };

  const rescan = () => {
    setResult(null);
    setSelected([]);
    setFrame(null);
    setError(null);
    setPhase('live');
  };

  const ordered = useMemo(() => (result ? readingOrder(result.blocks, selected) : []), [result, selected]);
  const selText = result ? ordered.map((i) => result.blocks[i].text).join(' ') : '';
  const autoSel = result ? [...result.selected].sort().join() === [...selected].sort().join() : false;
  const value =
    mode === 'id-card'
      ? (selText.replace(/\D/g, '').match(/\d{12}/)?.[0] ?? (autoSel ? result?.value : '') ?? '')
      : autoSel && result?.value
        ? result.value
        : selText;

  const toggle = (i: number) => {
    Haptics.selectionAsync().catch(() => {});
    setSelected((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));
  };

  const granted = !!permission?.granted;
  const frozen = phase !== 'live';
  const boxes = result && frame && size.W ? result.blocks : [];

  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root} onLayout={(e) => setSize({ W: e.nativeEvent.layout.width, H: e.nativeEvent.layout.height })}>
        {granted ? (
          <CameraView
            ref={cam}
            style={StyleSheet.absoluteFill}
            facing={facing}
            enableTorch={torch}
            onCameraReady={() => setReady(true)}
            onMountError={(e) => setError(e.message)}
            animateShutter={false}
          />
        ) : null}
        {frozen && frame ? <Image source={{ uri: frame.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}

        {/* Dim the picture a little once frozen, like Lens, so the selection stands out. */}
        {frozen ? <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.25)' }]} pointerEvents="none" /> : null}

        {!frozen && granted ? <ScanFrame /> : null}
        {(busy && !boxes.length) || phase === 'reading' ? <ScanDots W={size.W} H={size.H} /> : null}

        <Boxes
          key={round}
          blocks={boxes}
          frame={frame}
          W={size.W}
          H={size.H}
          selected={selected}
          ordered={ordered}
          interactive={phase === 'frozen'}
          dim={phase === 'live'}
          // The front-camera preview is mirrored but photos are not: mirror the live boxes to match.
          mirrored={phase === 'live' && facing === 'front'}
          onToggle={toggle}
        />

        <SafeAreaView edges={['top']} style={styles.top}>
          <Row style={{ justifyContent: 'space-between' }}>
            <RoundButton icon="close" label="Close scanner" onPress={onClose} />
            <View style={styles.titlePill}>
              <Icon name="carely" size={20} />
              <T variant="labelLg" color="#fff">
                {c.title}
              </T>
            </View>
            <Row gap={space.xs}>
              {Platform.OS !== 'web' ? (
                <RoundButton icon={torch ? 'flash_on' : 'flash_off'} label="Flashlight" onPress={() => setTorch((t) => !t)} />
              ) : null}
              <RoundButton icon="flip_camera_ios" label="Switch camera" onPress={() => setFacing((f) => (f === 'back' ? 'front' : 'back'))} />
            </Row>
          </Row>
          {!configured ? <AiSetupNote /> : null}
          {error ? (
            <View style={styles.errorPill}>
              <T variant="labelSm" color="#fff">
                {error}
              </T>
            </View>
          ) : null}
        </SafeAreaView>

        {!granted ? (
          <View style={styles.center}>
            <Icon name="photo_camera" size={48} color="#fff" />
            <T variant="titleMd" color="#fff" center>
              Allow camera access to scan
            </T>
            {permission && !permission.canAskAgain ? (
              <PermissionNote what="camera" />
            ) : (
              <Button label="Allow camera" icon="photo_camera" onPress={requestPermission} />
            )}
          </View>
        ) : null}

        <SafeAreaView edges={['bottom']} style={styles.bottom}>
          {phase === 'frozen' ? (
            <View style={styles.panel}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T variant="labelSm" color={colors.onSurfaceVariant}>
                  {selected.length ? `${selected.length} selected${autoSel ? ' • auto' : ''}` : result?.blocks.length ? 'Tap text to select it' : 'Photo captured'}
                </T>
                {result?.blocks.length ? (
                  <Pressable onPress={() => setSelected(result.blocks.map((_, i) => i))} hitSlop={8}>
                    <T variant="labelMd" color={colors.primary}>
                      Select all
                    </T>
                  </Pressable>
                ) : null}
              </Row>
              {selText ? (
                <T variant="titleMd" numberOfLines={3}>
                  {selText}
                </T>
              ) : null}
              {value && value !== selText ? (
                <T variant="labelMd" color={colors.primary}>
                  Found: {value}
                </T>
              ) : null}
              <Row>
                <Button label="Rescan" icon="refresh" variant="neutral" small onPress={rescan} />
                {selText ? (
                  <Button
                    label={copied ? 'Copied' : 'Copy'}
                    icon={copied ? 'check' : 'content_copy'}
                    variant="neutral"
                    small
                    onPress={async () => {
                      await Clipboard.setStringAsync(selText);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                  />
                ) : null}
                <View style={{ flex: 1 }} />
              </Row>
              {configured ? (
                <Button
                  label={value ? `${useLabel} “${value.length > 24 ? value.slice(0, 23) + '…' : value}”` : 'Select text to use it'}
                  icon={useLabel === 'Use' ? 'check' : 'attach_file'}
                  block
                  disabled={!value}
                  onPress={() => onDone({ mode, value, text: selText, fields: result?.fields ?? {}, photoUri: frame?.uri, base64: frame64 })}
                />
              ) : (
                <Button label={`${useLabel} demo result`} icon="image" variant="tonal" block onPress={() => onDone({ ...c.demo, photoUri: frame?.uri })} />
              )}
            </View>
          ) : (
            <View style={{ alignItems: 'center', gap: space.md }}>
              <View style={styles.hint}>
                {busy || phase === 'reading' ? <ActivityIndicator size="small" color="#fff" /> : <Icon name="center_focus_weak" size={16} color="#fff" />}
                <T variant="labelMd" color="#fff">
                  {phase === 'reading' ? 'Reading text…' : boxes.length ? `${boxes.length} lines found • looking for the ${c.looking}` : c.hint}
                </T>
              </View>
              {modes && modes.length > 1 && phase === 'live' ? (
                <View style={styles.modes} accessibilityRole="tablist">
                  {modes.map((m) => {
                    const on = m === mode;
                    return (
                      <Pressable
                        key={m}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: on }}
                        onPress={() => {
                          if (on) return;
                          Haptics.selectionAsync().catch(() => {});
                          setResult(null);
                          setSelected([]);
                          setFrame(null);
                          setError(null);
                          setMode(m);
                        }}
                        style={[styles.modeTab, on && styles.modeTabOn]}>
                        <Icon name={copy[m].icon} size={16} color={on ? colors.onPrimary : '#fff'} />
                        <T variant="labelMd" color={on ? colors.onPrimary : '#fff'}>
                          {copy[m].tab}
                        </T>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Capture and select text"
                onPress={capture}
                disabled={!granted || !ready || phase !== 'live'}
                style={({ pressed }) => [styles.shutter, pressed && { transform: [{ scale: 0.94 }] }]}>
                <View style={styles.shutterInner}>
                  <Icon name="search" size={30} color={colors.primary} />
                </View>
              </Pressable>
            </View>
          )}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

/* ------------------------------------------------------------------ overlay pieces */

function Boxes({
  blocks,
  frame,
  W,
  H,
  selected,
  ordered,
  interactive,
  dim,
  mirrored,
  onToggle,
}: {
  blocks: TextBlock[];
  frame: Frame | null;
  W: number;
  H: number;
  selected: number[];
  ordered: number[];
  interactive: boolean;
  dim: boolean;
  mirrored: boolean;
  onToggle: (i: number) => void;
}) {
  const [appear] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(appear, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 6 }).start();
  }, [appear]);
  if (!frame || !blocks.length) return null;
  const first = ordered[0];
  const last = ordered[ordered.length - 1];
  return (
    <Animated.View
      pointerEvents={interactive ? 'box-none' : 'none'}
      style={[
        StyleSheet.absoluteFill,
        {
          opacity: appear,
          transform: [{ scaleX: mirrored ? -1 : 1 }, { scale: appear.interpolate({ inputRange: [0, 1], outputRange: [1.03, 1] }) }],
        },
      ]}>
      {blocks.map((b, i) => {
        const r = place(b, frame, W, H);
        const on = selected.includes(i);
        return (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={`${on ? 'Selected' : 'Select'}: ${b.text}`}
            onPress={() => onToggle(i)}
            disabled={!interactive}
            style={[styles.box, r, on ? styles.boxOn : dim ? styles.boxLive : styles.boxOff]}>
            {i === first && on ? <Handle side="start" /> : null}
            {i === last && on ? <Handle side="end" /> : null}
          </Pressable>
        );
      })}
    </Animated.View>
  );
}

/** Lens-style teardrop selection handle. */
function Handle({ side }: { side: 'start' | 'end' }) {
  const start = side === 'start';
  return (
    <View pointerEvents="none" style={[styles.handle, start ? { left: -6, top: -22 } : { right: -6, bottom: -22 }]}>
      {start ? <View style={styles.handleDot} /> : null}
      <View style={styles.handleStem} />
      {!start ? <View style={styles.handleDot} /> : null}
    </View>
  );
}

/** Corner brackets showing where to aim. */
function ScanFrame() {
  const [pulse] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.97] });
  return (
    <View pointerEvents="none" style={styles.frameWrap}>
      <Animated.View style={[styles.frame, { transform: [{ scale }] }]}>
        {(['tl', 'tr', 'bl', 'br'] as const).map((k) => (
          <View key={k} style={[styles.corner, corners[k]]} />
        ))}
      </Animated.View>
    </View>
  );
}

/** Twinkling dots while the frame is being read (Lens shows these before boxes appear). */
function ScanDots({ W, H }: { W: number; H: number }) {
  const dots = useMemo(
    () => Array.from({ length: 18 }, (_, i) => ({ x: 0.15 + ((i * 37) % 70) / 100, y: 0.25 + ((i * 53) % 45) / 100, d: (i * 130) % 900 })),
    [],
  );
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1200, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [t]);
  if (!W) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {dots.map((d, i) => {
        const p = d.d / 1200;
        const o = t.interpolate({
          inputRange: [0, p, Math.min(p + 0.25, 0.99), 1],
          outputRange: [0.1, 1, 0.1, 0.1],
        });
        return <Animated.View key={i} style={[styles.spark, { left: d.x * W, top: d.y * H, opacity: o }]} />;
      })}
    </View>
  );
}

function RoundButton({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.round} hitSlop={6}>
      <Icon name={icon} size={22} color="#fff" />
    </Pressable>
  );
}

const lens = '#7ED9A2';
const corners = {
  tl: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 18 },
  tr: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 18 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 18 },
  br: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 18 },
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  top: { position: 'absolute', left: 0, right: 0, top: 0, padding: space.md, gap: space.sm },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: space.md },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xl },
  titlePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.full,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.45)' },
  errorPill: { alignSelf: 'center', paddingHorizontal: space.md, paddingVertical: space.xs, borderRadius: radius.full, backgroundColor: 'rgba(186,26,26,0.85)' },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.full,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  modes: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: radius.full, backgroundColor: 'rgba(0,0,0,0.55)' },
  modeTab: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.sm + 4, paddingVertical: space.sm, borderRadius: radius.full },
  modeTabOn: { backgroundColor: colors.primary },
  shutter: { width: 78, height: 78, borderRadius: 39, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  panel: { gap: space.sm, padding: space.md, borderRadius: radius.xl, backgroundColor: colors.surfaceLowest },
  frameWrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  frame: { width: '78%', aspectRatio: 1.2 },
  corner: { position: 'absolute', width: 36, height: 36, borderColor: '#fff' },
  spark: { position: 'absolute', width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff' },
  box: { position: 'absolute', borderRadius: 6 },
  boxLive: {
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.95)',
    backgroundColor: 'rgba(255,255,255,0.15)',
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 0 },
  },
  boxOff: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.9)', backgroundColor: 'rgba(255,255,255,0.18)' },
  boxOn: { backgroundColor: 'rgba(126,217,162,0.5)', borderWidth: 1.5, borderColor: lens },
  handle: { position: 'absolute', alignItems: 'center' },
  handleDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: lens },
  handleStem: { width: 2, height: 10, backgroundColor: lens },
});
