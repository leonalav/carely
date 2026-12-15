import { gsap } from 'gsap/gsap-core';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Image, StyleSheet, View } from 'react-native';

import { brand } from '@/components/logo';

const MARK = 176;
const WORD_H = 64;
const WORD_W = WORD_H * brand.wordmarkRatio;
const BAR_W = 120;

const orange = '#E29833';
const green = '#2C4C3A';

/** Every value GSAP animates. GSAP tweens this plain object; we copy it into Animated.Values on each tick. */
const start = {
  crescentO: 0, crescentR: -140, crescentS: 0.82,
  arcO: 0, arcR: -70,
  topO: 0, topX: 46, topY: -34,
  botO: 0, botX: 46, botY: 34,
  dotS: 0,
  ringS: 0.4, ringO: 0,
  markY: 0, markS: 1,
  l0: 0, l1: 0, l2: 0, l3: 0, l4: 0, l5: 0,
  barO: 0, bar: 0,
  exitO: 1, exitS: 1,
};
type Key = keyof typeof start;
// Iterate these, not Object.keys(state): GSAP adds its own `_gsap` cache to the tweened object.
const KEYS = Object.keys(start) as Key[];

/**
 * Animated brand reception shown on launch, made with GSAP.
 * The mark builds piece by piece, the dot pops, "Carely" rises letter by letter,
 * and a slim bar fills until `ready` is true. Then the intro fades out and calls `onDone`.
 */
export function Intro({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const [v] = useState(() => {
    const out = {} as Record<Key, Animated.Value>;
    (Object.keys(start) as Key[]).forEach((k) => (out[k] = new Animated.Value(start[k])));
    return out;
  });
  const [state] = useState(() => ({ ...start }));
  const tl = useRef<ReturnType<typeof gsap.timeline> | null>(null);
  const shown = useRef(false);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const sync = () => KEYS.forEach((k) => v[k].setValue(state[k]));
    const t = gsap.timeline({ paused: true, onUpdate: sync, defaults: { ease: 'power3.out' } });

    // 1. Mark builds: crescent sweeps round, arc follows, leaves glide in.
    t.to(state, { crescentO: 1, crescentR: 0, crescentS: 1, duration: 1.1, ease: 'expo.out' }, 0.1)
      .to(state, { arcO: 1, arcR: 0, duration: 0.9, ease: 'expo.out' }, 0.32)
      .to(state, { topO: 1, topX: 0, topY: 0, duration: 0.8 }, 0.55)
      .to(state, { botO: 1, botX: 0, botY: 0, duration: 0.8 }, 0.7)
      // 2. The dot (the person at the centre of care) pops with a soft ripple.
      .to(state, { dotS: 1, duration: 0.6, ease: 'back.out(3)' }, 1.15)
      .to(state, { ringO: 0.55, duration: 0.12, ease: 'none' }, 1.2)
      .to(state, { ringS: 3.2, ringO: 0, duration: 0.9, ease: 'power2.out' }, 1.25)
      // 3. Mark lifts, wordmark rises letter by letter.
      .to(state, { markY: -WORD_H * 0.75, markS: 0.86, duration: 0.8, ease: 'power3.inOut' }, 1.55);
    (['l0', 'l1', 'l2', 'l3', 'l4', 'l5'] as const).forEach((k, i) =>
      t.to(state, { [k]: 1, duration: 0.65 }, 1.85 + i * 0.07),
    );
    // 4. Loading bar appears and fills to 85% while we wait for the app.
    t.to(state, { barO: 1, duration: 0.3 }, 2.3)
      .to(state, { bar: 0.85, duration: 0.9, ease: 'power1.inOut' }, 2.35)
      .addLabel('hold');

    tl.current = t;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) t.progress(1);
        else t.play();
      });
    return () => {
      cancelled = true;
      t.kill();
    };
  }, [state, v]);

  // When the app is ready and the build has played, fill the bar and fade out.
  useEffect(() => {
    const t = tl.current;
    if (!ready || !t || shown.current) return;
    shown.current = true;
    const sync = () => KEYS.forEach((k) => v[k].setValue(state[k]));
    const exit = () =>
      gsap
        .timeline({ onUpdate: sync, onComplete: () => doneRef.current() })
        .to(state, { bar: 1, duration: 0.35, ease: 'power2.out' })
        .to(state, { exitO: 0, exitS: 1.06, duration: 0.5, ease: 'power2.in' }, '+=0.15');
    if (t.progress() >= 1) exit();
    else t.eventCallback('onComplete', exit);
  }, [ready, state, v]);

  const deg = (k: Key) => v[k].interpolate({ inputRange: [-360, 360], outputRange: ['-360deg', '360deg'] });
  const layer = { position: 'absolute' as const, width: MARK, height: MARK };

  return (
    <Animated.View
      pointerEvents="none"
      accessible
      accessibilityLabel="Carely is loading"
      style={[StyleSheet.absoluteFill, styles.root, { opacity: v.exitO }]}>
      <Animated.View style={{ alignItems: 'center', transform: [{ scale: v.exitS }] }}>
        <Animated.View style={{ width: MARK, height: MARK, transform: [{ translateY: v.markY }, { scale: v.markS }] }}>
          <Animated.Image
            source={brand.layers.crescent}
            style={[layer, { opacity: v.crescentO, transform: [{ rotate: deg('crescentR') }, { scale: v.crescentS }] }]}
          />
          <Animated.Image source={brand.layers.arc} style={[layer, { opacity: v.arcO, transform: [{ rotate: deg('arcR') }] }]} />
          <Animated.Image
            source={brand.layers.leafTop}
            style={[layer, { opacity: v.topO, transform: [{ translateX: v.topX }, { translateY: v.topY }] }]}
          />
          <Animated.Image
            source={brand.layers.leafBottom}
            style={[layer, { opacity: v.botO, transform: [{ translateX: v.botX }, { translateY: v.botY }] }]}
          />
          <Animated.View
            style={[
              styles.ring,
              {
                left: MARK * brand.dotCenter.x - 14,
                top: MARK * brand.dotCenter.y - 14,
                opacity: v.ringO,
                transform: [{ scale: v.ringS }],
              },
            ]}
          />
          <Animated.Image
            source={brand.layers.dot}
            style={[
              layer,
              {
                // Scale the dot around its own centre, not the canvas centre.
                transform: [
                  { translateX: MARK * (brand.dotCenter.x - 0.5) },
                  { translateY: MARK * (brand.dotCenter.y - 0.5) },
                  { scale: v.dotS },
                  { translateX: -MARK * (brand.dotCenter.x - 0.5) },
                  { translateY: -MARK * (brand.dotCenter.y - 0.5) },
                ],
              },
            ]}
          />
        </Animated.View>

        <View style={{ width: WORD_W, height: WORD_H, marginTop: -WORD_H * 0.55 }}>
          {brand.letters.map((src: number, i: number) => {
            const p = v[`l${i}` as Key];
            return (
              <Animated.Image
                key={i}
                source={src}
                style={{
                  position: 'absolute',
                  width: WORD_W,
                  height: WORD_H,
                  opacity: p,
                  transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) }],
                }}
              />
            );
          })}
        </View>

        <Animated.View style={[styles.track, { opacity: v.barO }]}>
          <Animated.View
            style={[
              styles.fill,
              { transform: [{ translateX: v.bar.interpolate({ inputRange: [0, 1], outputRange: [-BAR_W, 0] }) }] },
            ]}
          />
        </Animated.View>
      </Animated.View>
      {/* Preload the full mark so screens that show it don't flash. */}
      <Image source={brand.mark} style={{ width: 1, height: 1, opacity: 0, position: 'absolute' }} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: brand.cream, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  ring: { position: 'absolute', width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: orange },
  track: { width: BAR_W, height: 3, borderRadius: 2, marginTop: 28, overflow: 'hidden', backgroundColor: 'rgba(44,76,58,0.12)' },
  fill: { width: BAR_W, height: 3, borderRadius: 2, backgroundColor: green },
});
