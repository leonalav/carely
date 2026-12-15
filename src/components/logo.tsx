import { Image, type ImageStyle, type StyleProp } from 'react-native';

/** The Carely mark (no wordmark). Source art: assets/images/brand. */
export const brand = {
  mark: require('@/assets/images/brand/mark.png'),
  wordmark: require('@/assets/images/brand/wordmark.png'),
  /** Mark split into layers that share one canvas, for the intro animation. */
  layers: {
    crescent: require('@/assets/images/brand/mark-crescent.png'),
    arc: require('@/assets/images/brand/mark-arc.png'),
    leafTop: require('@/assets/images/brand/mark-leaf-top.png'),
    leafBottom: require('@/assets/images/brand/mark-leaf-bottom.png'),
    dot: require('@/assets/images/brand/mark-dot.png'),
  },
  /** "Carely" split into letters that share one canvas. */
  letters: [
    require('@/assets/images/brand/word-c.png'),
    require('@/assets/images/brand/word-a.png'),
    require('@/assets/images/brand/word-r.png'),
    require('@/assets/images/brand/word-e.png'),
    require('@/assets/images/brand/word-l.png'),
    require('@/assets/images/brand/word-y.png'),
  ],
  /** Wordmark canvas is 760 x 275. */
  wordmarkRatio: 760 / 275,
  /** Centre of the orange dot, as a fraction of the mark's size. */
  dotCenter: { x: 0.566, y: 0.503 },
  cream: '#F7F6F1',
};

export function Logo({ size = 40, style }: { size?: number; style?: StyleProp<ImageStyle> }) {
  return <Image source={brand.mark} style={[{ width: size, height: size }, style]} accessibilityLabel="Carely" />;
}

export function Wordmark({ height = 28, style }: { height?: number; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={brand.wordmark}
      style={[{ height, width: height * brand.wordmarkRatio }, style]}
      accessibilityLabel="Carely"
    />
  );
}
