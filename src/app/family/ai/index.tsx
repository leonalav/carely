import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AiConversation, CAMERA_MODES } from '@/components/ai-conversation';
import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Avatar, Button, Row } from '@/components/ui';
import { useElder } from '@/data/elder-context';
import type { ScanMode } from '@/lib/ai';
import { colors, radius, space } from '@/theme/tokens';

const quick = [
  { icon: 'monitor_heart', label: 'Blood pressure this week', q: 'How was her blood pressure this week?' },
  { icon: 'medication', label: 'Today’s medicines', q: 'Which medicines has she taken today?' },
  { icon: 'person_add', label: 'Book a caregiver', q: 'Who is free tomorrow at 2pm for 3 hours?' },
  { icon: 'calendar_month', label: 'This week’s calendar', q: 'What’s on the calendar this week?' },
  { icon: 'account_balance_wallet', label: 'Care spending', q: 'How much did we spend on her care this month?' },
  { icon: 'assignment_turned_in', label: 'Last visit report', q: 'Show me the last visit report.' },
];

const cameraCopy: Record<string, { icon: string; label: string; sub: string }> = {
  medicine: { icon: 'medication', label: 'Medicine', sub: 'Check a pill box' },
  document: { icon: 'description', label: 'Document', sub: 'Rx, lab result' },
  text: { icon: 'text_fields', label: 'Any text', sub: 'Select & ask' },
};

/** "Carely AI": a new conversation. Quick actions and camera modes until the first message. */
export default function CarelyAgent() {
  const params = useLocalSearchParams<{ q?: string; camera?: string; voice?: string }>();
  const { active } = useElder();
  const first = active.shortName.split(' (')[0];
  return (
    <AiConversation
      prompt={params.q}
      camera={CAMERA_MODES.includes(params.camera as ScanMode) ? (params.camera as ScanMode) : undefined}
      handsFree={params.voice === '1'}
      empty={({ ask, openCamera, startVoice }) => (
        <View style={{ gap: space.md }}>
          <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.sm }}>
            <View style={styles.orb}>
              <Icon name="carely" size={48} />
            </View>
            <T variant="headlineMd" center>
              Good morning, Minh
            </T>
            <T color={colors.onSurfaceVariant} center>
              Ask about {first}’s health, medicines, visits or costs. Answers come from the care circle’s shared records.
            </T>
            <View style={styles.contextPill}>
              <Avatar source={active.photo} initials="L" size={24} />
              <T variant="labelSm">
                {first} • {active.vitals.bp} • 3 tabs left
              </T>
            </View>
          </View>

          <T variant="labelMd" color={colors.onSurfaceVariant}>
            Ask with the camera
          </T>
          <Row gap={space.sm} style={{ alignItems: 'stretch' }}>
            {CAMERA_MODES.map((m) => (
              <Pressable key={m} accessibilityRole="button" onPress={() => openCamera(m)} style={({ pressed }) => [styles.mode, pressed && { backgroundColor: colors.surfaceLow }]}>
                <Icon name={cameraCopy[m].icon} size={22} color={colors.primary} />
                <T variant="labelMd" numberOfLines={1}>
                  {cameraCopy[m].label}
                </T>
                <T variant="labelSm" color={colors.onSurfaceVariant} numberOfLines={2}>
                  {cameraCopy[m].sub}
                </T>
              </Pressable>
            ))}
          </Row>
          <Pressable accessibilityRole="button" onPress={startVoice} style={({ pressed }) => [styles.voice, pressed && { opacity: 0.9 }]}>
            <Icon name="graphic_eq" size={22} color={colors.onPrimary} />
            <View style={{ flex: 1 }}>
              <T variant="labelLg" color={colors.onPrimary}>
                Voice agent
              </T>
              <T variant="labelSm" color={colors.inversePrimary}>
                Talk hands-free in English or Tiếng Việt
              </T>
            </View>
            <Icon name="mic" size={22} color={colors.onPrimary} />
          </Pressable>

          <T variant="labelMd" color={colors.onSurfaceVariant}>
            Try asking
          </T>
          <View style={styles.grid}>
            {quick.map((x) => (
              <Pressable key={x.label} accessibilityRole="button" onPress={() => ask(x.q)} style={({ pressed }) => [styles.quick, pressed && { backgroundColor: colors.surfaceLow }]}>
                <Icon name={x.icon} size={20} color={colors.primary} />
                <T variant="labelMd" style={{ flex: 1 }}>
                  {x.label}
                </T>
              </Pressable>
            ))}
          </View>
          <Button label="See every card Carely AI can show" icon="dashboard_customize" variant="text" onPress={() => router.push('/family/ai/artifacts')} />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  orb: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceLowest,
    borderWidth: 6,
    borderColor: colors.secondaryContainer,
  },
  contextPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    padding: 4,
    paddingRight: space.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
  },
  mode: {
    flex: 1,
    gap: 2,
    padding: space.sm + 2,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
  },
  voice: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.primary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  quick: {
    flexBasis: '47%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 56,
    padding: space.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
  },
});
