import { type Href, router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import {
  Image,
  type ImageSourcePropType,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  View,
  type ViewStyle,
  type StyleProp,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { colors, radius, space, target, targetLarge, type } from '@/theme/tokens';

/* ---------------------------------------------------------------- layout */

/**
 * A full screen: a fixed header, scrolling content and an optional fixed footer
 * (tab screens get their bottom bar from the tab navigator instead).
 */
export function Screen({
  header,
  children,
  footer,
  large,
  scroll = true,
  contentStyle,
}: {
  header?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** Wider margins and gaps for the Elderly screens. */
  large?: boolean;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  const pad = large ? space.page : space.md;
  const body = [
    { padding: pad, gap: large ? space.lg : space.md, paddingBottom: space.xl },
    contentStyle,
  ];
  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      {header}
      {scroll ? (
        <ScrollView contentContainerStyle={body} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, body]}>{children}</View>
      )}
      {footer ? (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.md) }]}>
          {footer}
        </View>
      ) : null}
    </SafeAreaView>
  );
}

export function Row({
  children,
  gap = space.sm,
  style,
}: {
  children: ReactNode;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Grid({
  children,
  columns = 2,
  gap = space.sm,
}: {
  children: ReactNode[];
  columns?: number;
  gap?: number;
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
      {children.map((child, i) => (
        // flexBasis a little under 1/columns leaves room for the gap; flexGrow fills the rest.
        <View key={i} style={{ flexGrow: 1, flexBasis: `${Math.floor(100 / columns) - 5}%` }}>
          {child}
        </View>
      ))}
    </View>
  );
}

/* ---------------------------------------------------------------- headers */

export function TopBar({
  title,
  subtitle,
  back,
  leading,
  actions,
  large,
}: {
  title: string;
  subtitle?: string;
  /** Show a back button. Pass an href to use when there is no history. */
  back?: Href | true;
  leading?: ReactNode;
  actions?: ReactNode;
  large?: boolean;
}) {
  return (
    <View style={[styles.topBar, large && { paddingHorizontal: space.page }]}>
      <Row style={{ flex: 1, minWidth: 0 }}>
        {back ? (
          <IconButton
            name="arrow_back"
            label="Back"
            size={large ? targetLarge : target}
            onPress={() => {
              if (router.canGoBack()) router.back();
              else if (back !== true) router.replace(back);
            }}
          />
        ) : null}
        {leading}
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant={large ? 'headlineLg' : 'titleMd'} numberOfLines={1}>
            {title}
          </T>
          {subtitle ? (
            <T variant={large ? 'labelMd' : 'labelSm'} color={colors.primary} numberOfLines={1}>
              {subtitle}
            </T>
          ) : null}
        </View>
      </Row>
      {actions ? <Row>{actions}</Row> : null}
    </View>
  );
}

export function IconButton({
  name,
  label,
  onPress,
  size = target,
  tone = 'neutral',
  badge,
}: {
  name: string;
  label: string;
  onPress?: () => void;
  size?: number;
  tone?: 'neutral' | 'danger' | 'primary';
  badge?: string;
}) {
  const bg = tone === 'danger' ? colors.error : tone === 'primary' ? colors.primary : colors.surfaceLow;
  const fg = tone === 'neutral' ? colors.onSurface : colors.onPrimary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        { width: size, height: size, backgroundColor: bg, opacity: pressed ? 0.7 : 1 },
        tone === 'neutral' && styles.outlined,
      ]}>
      <Icon name={name} size={Math.round(size * 0.44)} color={fg} />
      {badge ? (
        <View style={styles.dotBadge}>
          <T variant="labelSm" color={colors.onPrimary} style={{ fontSize: 10, lineHeight: 12 }}>
            {badge}
          </T>
        </View>
      ) : null}
    </Pressable>
  );
}

export function HelpButton({
  onPress,
  large,
  compact,
}: {
  onPress?: () => void;
  large?: boolean;
  /** Icon only, for crowded headers. */
  compact?: boolean;
}) {
  if (compact) return <IconButton name="help" label="Help" onPress={onPress} />;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.help, styles.outlined, large && { minHeight: targetLarge, minWidth: targetLarge, flexDirection: 'column', gap: 0 }]}>
      <Icon name="help" size={large ? 20 : 18} color={colors.primary} />
      <T variant="labelSm">Help</T>
    </Pressable>
  );
}

/* ---------------------------------------------------------------- buttons */

type ButtonVariant = 'primary' | 'tonal' | 'neutral' | 'outline' | 'danger' | 'inverse' | 'text';

const buttonColors: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.primary, fg: colors.onPrimary },
  tonal: { bg: colors.secondaryContainer, fg: colors.onSecondaryContainer },
  neutral: { bg: colors.surfaceContainer, fg: colors.onSurface },
  outline: { bg: colors.surfaceLowest, fg: colors.onSurface, border: colors.outlineVariant },
  danger: { bg: colors.error, fg: colors.onPrimary },
  inverse: { bg: colors.surfaceLowest, fg: colors.primary },
  text: { bg: 'transparent', fg: colors.primary },
};

export function Button({
  label,
  onPress,
  href,
  variant = 'primary',
  icon,
  iconRight,
  large,
  small,
  block,
  disabled,
  style,
}: {
  label: string;
  onPress?: () => void;
  href?: Href;
  variant?: ButtonVariant;
  icon?: string;
  iconRight?: string;
  large?: boolean;
  small?: boolean;
  block?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = buttonColors[variant];
  const press = onPress ?? (href ? () => router.push(href) : undefined);
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={press}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: c.bg,
          minHeight: large ? targetLarge : target,
          paddingHorizontal: variant === 'text' ? space.sm : small ? space.md : space.lg,
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        },
        c.border ? { borderWidth: 1, borderColor: c.border } : null,
        block && { alignSelf: 'stretch' },
        style,
      ]}>
      {icon ? <Icon name={icon} size={large ? 22 : 18} color={c.fg} /> : null}
      <T variant={large ? 'labelLg' : small ? 'labelSm' : 'labelMd'} color={c.fg} numberOfLines={1}>
        {label}
      </T>
      {iconRight ? <Icon name={iconRight} size={large ? 22 : 18} color={c.fg} /> : null}
    </Pressable>
  );
}

/* ---------------------------------------------------------------- surfaces */

export function Card({
  children,
  highlight,
  tone = 'lowest',
  onPress,
  href,
  style,
  padding = space.md,
}: {
  children: ReactNode;
  highlight?: boolean | 'warning';
  tone?: 'lowest' | 'low' | 'primary' | 'success';
  onPress?: () => void;
  href?: Href;
  style?: StyleProp<ViewStyle>;
  padding?: number;
}) {
  const bg = {
    lowest: colors.surfaceLowest,
    low: colors.surfaceLow,
    primary: colors.primary,
    success: colors.successContainer,
  }[tone];
  const borderColor =
    highlight === 'warning' ? colors.warning : highlight ? colors.primary : colors.outlineVariant;
  const cardStyle = [
    styles.card,
    {
      backgroundColor: bg,
      padding,
      borderColor: tone === 'primary' || tone === 'success' ? bg : borderColor,
      borderWidth: highlight === true ? 2 : 1,
    },
    style,
  ];
  const press = onPress ?? (href ? () => router.push(href) : undefined);
  if (!press) return <View style={cardStyle}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={press}
      style={({ pressed }) => [cardStyle, pressed && { opacity: 0.85 }]}>
      {children}
    </Pressable>
  );
}

export function SectionHeader({
  title,
  action,
  onAction,
  href,
  large,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  href?: Href;
  large?: boolean;
}) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <T variant={large ? 'titleLg' : 'titleMd'}>{title}</T>
      {action ? <Button variant="text" label={action} onPress={onAction} href={href} iconRight="chevron_right" /> : null}
    </Row>
  );
}

type Tone = 'success' | 'warning' | 'secondary' | 'neutral' | 'error' | 'primary';
const toneColors: Record<Tone, { bg: string; fg: string }> = {
  success: { bg: colors.successContainer, fg: colors.onSuccessContainer },
  warning: { bg: colors.warningContainer, fg: colors.onWarningContainer },
  secondary: { bg: colors.secondaryContainer, fg: colors.onSecondaryContainer },
  neutral: { bg: colors.surfaceContainer, fg: colors.onSurfaceVariant },
  error: { bg: colors.errorContainer, fg: colors.onErrorContainer },
  primary: { bg: colors.primary, fg: colors.onPrimary },
};

export function Badge({ label, icon, tone = 'success' }: { label: string; icon?: string; tone?: Tone }) {
  const c = toneColors[tone];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      {icon ? <Icon name={icon} size={14} color={c.fg} /> : null}
      <T variant="labelSm" color={c.fg} numberOfLines={1}>
        {label}
      </T>
    </View>
  );
}

export function IconTile({
  name,
  tone = 'secondary',
  size = 40,
}: {
  name: string;
  tone?: Tone | 'plain';
  size?: number;
}) {
  const c = tone === 'plain' ? { bg: colors.surfaceContainer, fg: colors.primary } : toneColors[tone];
  return (
    <View style={[styles.tile, { width: size, height: size, backgroundColor: c.bg }]}>
      <Icon name={name} size={Math.round(size * 0.5)} color={c.fg} />
    </View>
  );
}

export function Avatar({
  source,
  initials,
  size = 48,
  rounded = true,
}: {
  source?: ImageSourcePropType;
  initials?: string;
  size?: number;
  rounded?: boolean;
}) {
  const shape = { width: size, height: size, borderRadius: rounded ? size / 2 : radius.md };
  if (source) return <Image source={source} style={shape} />;
  return (
    <View style={[shape, styles.tile, { backgroundColor: colors.secondaryContainer }]}>
      <T variant="labelMd" color={colors.onSecondaryContainer}>
        {initials}
      </T>
    </View>
  );
}

/* ---------------------------------------------------------------- inputs */

export function Chip({
  label,
  selected,
  onPress,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: string;
}) {
  const fg = selected ? colors.onPrimary : colors.onSurface;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        selected
          ? { backgroundColor: colors.primary, borderColor: colors.primary }
          : { backgroundColor: colors.surfaceLowest, borderColor: colors.outlineVariant },
      ]}>
      {selected ? <Icon name="check" size={16} color={fg} /> : icon ? <Icon name={icon} size={16} color={fg} /> : null}
      <T variant="labelSm" color={fg}>
        {label}
      </T>
    </Pressable>
  );
}

export function ChipGroup({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{children}</View>;
}

export function Segmented<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string; icon?: string }[];
  value: K;
  onChange: (k: K) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.key)}
            style={[styles.segment, active && { backgroundColor: colors.surfaceLowest }]}>
            {o.icon ? <Icon name={o.icon} size={18} color={active ? colors.primary : colors.onSurfaceVariant} /> : null}
            <T variant="labelMd" color={active ? colors.primary : colors.onSurfaceVariant} numberOfLines={1}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Toggle({ value, onChange, label, hint, icon }: {
  value: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
  icon?: string;
}) {
  return (
    <Row style={{ justifyContent: 'space-between', minHeight: target }}>
      <Row style={{ flex: 1 }}>
        {icon ? <Icon name={icon} color={colors.primary} /> : null}
        <View style={{ flex: 1 }}>
          <T variant="labelMd">{label}</T>
          {hint ? <T variant="labelSm" color={colors.onSurfaceVariant}>{hint}</T> : null}
        </View>
      </Row>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.primary, false: colors.surfaceHighest }}
        thumbColor={colors.surfaceLowest}
      />
    </Row>
  );
}

export function ProgressBar({ value, color = colors.primary }: { value: number; color?: string }) {
  return (
    <View style={styles.progressTrack}>
      <View style={{ width: `${Math.round(value * 100)}%`, backgroundColor: color, height: '100%', borderRadius: radius.full }} />
    </View>
  );
}

export function Field(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  keyboard?: 'default' | 'number-pad' | 'phone-pad' | 'email-address' | 'url';
  /** Hide the text (for secrets). */
  secure?: boolean;
  optional?: boolean;
}) {
  return (
    <View style={{ gap: 4 }}>
      <T variant="labelSm" color={colors.onSurfaceVariant}>
        {props.label}{' '}
        <T variant="labelSm" color={props.optional ? colors.onSurfaceVariant : colors.primary}>
          • {props.optional ? 'Optional' : 'Required'}
        </T>
      </T>
      <TextInput
        value={props.value}
        onChangeText={props.onChange}
        placeholder={props.placeholder}
        placeholderTextColor={colors.outline}
        keyboardType={props.keyboard}
        secureTextEntry={props.secure}
        autoCapitalize={props.secure || props.keyboard === 'url' ? 'none' : undefined}
        autoCorrect={props.secure || props.keyboard === 'url' ? false : undefined}
        accessibilityLabel={props.label}
        style={styles.input}
      />
    </View>
  );
}

/* ---------------------------------------------------------------- lists */

export function ListItem({
  icon,
  iconTone,
  leading,
  title,
  subtitle,
  trailing,
  onPress,
  href,
  chevron,
}: {
  icon?: string;
  iconTone?: Tone | 'plain';
  leading?: ReactNode;
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
  onPress?: () => void;
  href?: Href;
  chevron?: boolean;
}) {
  return (
    <Card onPress={onPress} href={href}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row style={{ flex: 1, minWidth: 0 }}>
          {leading ?? (icon ? <IconTile name={icon} tone={iconTone} /> : null)}
          <View style={{ flex: 1, minWidth: 0 }}>
            <T variant="titleMd">{title}</T>
            {subtitle ? <T variant="labelSm" color={colors.onSurfaceVariant}>{subtitle}</T> : null}
          </View>
        </Row>
        {trailing}
        {chevron ? <Icon name="chevron_right" color={colors.onSurfaceVariant} /> : null}
      </Row>
    </Card>
  );
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: colors.outlineVariant }} />;
}

/** Small caption under a screen, e.g. the medical disclaimer. */
export function Disclaimer({ children }: { children: string }) {
  return (
    <T variant="labelSm" color={colors.onSurfaceVariant} center>
      {children}
    </T>
  );
}

/* ---------------------------------------------------------------- sheets */

export function Sheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  large,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children?: ReactNode;
  large?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <T variant="headlineMd">{title}</T>
            {subtitle ? <T color={colors.onSurfaceVariant}>{subtitle}</T> : null}
          </View>
          <IconButton name="close" label="Close" onPress={onClose} size={large ? targetLarge : target} />
        </Row>
        <ScrollView style={{ maxHeight: 520 }} contentContainerStyle={{ gap: space.sm }}>
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

/**
 * The designs open a simple "title + text + Done" sheet from many buttons.
 * `const [info, sheet] = useInfoSheet()` → call `info('Title', 'Body')` and render `{sheet}`.
 */
export function useInfoSheet(large?: boolean) {
  const [content, setContent] = useState<{ title: string; body: string } | null>(null);
  const close = () => setContent(null);
  const sheet = (
    <Sheet visible={!!content} onClose={close} title={content?.title ?? ''} large={large}>
      <T variant={large ? 'bodyLg' : 'bodyMd'} color={colors.onSurfaceVariant}>
        {content?.body}
      </T>
      <Button label="Done" onPress={close} large={large} block style={{ marginTop: space.sm }} />
    </Sheet>
  );
  return [(title: string, body: string) => setContent({ title, body }), sheet] as const;
}

/* ---------------------------------------------------------------- styles */

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  footer: {
    paddingHorizontal: space.md,
    paddingTop: space.md,
    backgroundColor: colors.surfaceLowest,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    gap: space.sm,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingTop: space.sm,
    paddingBottom: space.md,
    backgroundColor: colors.surfaceLowest,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  iconButton: { borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  outlined: { borderWidth: 1, borderColor: colors.outlineVariant },
  dotBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  help: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: target,
    paddingHorizontal: space.sm,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceLow,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    borderRadius: radius.full,
  },
  card: { borderRadius: radius.lg, gap: space.sm },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: space.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  tile: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 40,
    paddingHorizontal: space.md,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  segmented: {
    flexDirection: 'row',
    gap: space.xs,
    padding: space.xs,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceContainer,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
    minHeight: target,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    paddingHorizontal: space.xs,
  },
  input: {
    ...type.bodyMd,
    minHeight: target,
    paddingHorizontal: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
    color: colors.onSurface,
  },
  progressTrack: {
    height: 10,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
    overflow: 'hidden',
  },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surfaceLowest,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: space.lg,
    gap: space.md,
  },
});
