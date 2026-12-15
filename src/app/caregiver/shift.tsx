import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Avatar, Badge, Button, Card, HelpButton, IconButton, ProgressBar, Row, Screen, Sheet, TopBar, useInfoSheet } from '@/components/ui';
import { photos } from '@/data/mock';
import { colors, fonts, radius, space } from '@/theme/tokens';

const initialTasks = [
  { id: 'amlo', label: 'Confirm morning Amlodipine 5mg', time: '09:05', done: true },
  { id: 'bp', label: 'Log morning blood pressure & SpO₂', time: '09:15', done: true },
  { id: 'escort', label: 'Escort to Cho Ray Cardiology', time: '10:30', done: false },
  { id: 'knee', label: 'Gentle knee mobility exercises (15m)', time: '11:45', done: false },
  { id: 'lunch', label: 'Prepare low-salt soft lunch', time: '12:00', done: false },
  { id: 'met', label: 'Confirm noon Metformin 500mg', time: '12:30', done: false },
];

/** "Active Shift & Checklist". */
export default function ActiveShift() {
  const [info, sheet] = useInfoSheet();
  const [tasks, setTasks] = useState(initialTasks);
  const [vitals, setVitals] = useState({ bp: '122/78', sugar: '105', spo2: '98' });
  const [complete, setComplete] = useState(false);
  const done = tasks.filter((t) => t.done).length;

  return (
    <Screen
      header={
        <TopBar
          back="/caregiver"
          title="Active Shift"
          subtitle="Mrs. Lan • 09:00 – 13:00"
          actions={
            <Row gap={space.xs}>
              <IconButton name="shield_person" label="Safety SOS" tone="danger" onPress={() => info('Safety SOS', 'Carely safety team has your live location. Tap call if you feel unsafe.')} />
              <HelpButton compact onPress={() => info('Shift', 'Tick tasks as you go. The family sees updates live.')} />
            </Row>
          }
        />
      }
      footer={
        <Button
          label="Complete shift & send report"
          icon="task_alt"
          block
          disabled={done < tasks.length}
          onPress={() => setComplete(true)}
        />
      }>
      <Card highlight>
        <Row>
          <Avatar source={photos.lan} size={56} />
          <View style={{ flex: 1, gap: 2 }}>
            <Badge label="GPS Verified • 09:02" icon="location_on" />
            <T variant="titleMd">Mrs. Nguyen Thi Lan (76)</T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              214 Pasteur, Ward 6, District 3
            </T>
          </View>
          <IconButton name="photo_camera" label="Add photo" tone="primary" onPress={() => info('Photo added', 'Your photo was attached to today’s visit report.')} />
        </Row>
      </Card>

      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="titleMd">Care checklist</T>
        <Badge label={`${done} / ${tasks.length} done`} tone={done === tasks.length ? 'success' : 'secondary'} />
      </Row>
      <ProgressBar value={done / tasks.length} />
      <Card padding={space.xs}>
        {tasks.map((t) => (
          <Pressable
            key={t.id}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: t.done }}
            onPress={() => setTasks((all) => all.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))}
            style={({ pressed }) => [styles.task, pressed && { backgroundColor: colors.surfaceLow }]}>
            <Icon name={t.done ? 'check_circle' : 'radio_button_unchecked'} size={26} color={t.done ? colors.primary : colors.outline} />
            <T style={[{ flex: 1 }, t.done && { textDecorationLine: 'line-through', color: colors.onSurfaceVariant }]}>{t.label}</T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {t.time}
            </T>
          </Pressable>
        ))}
      </Card>

      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="titleMd">Vitals logged</T>
        <Badge label="Synced to family" icon="check_circle" />
      </Row>
      <Row style={{ alignItems: 'stretch' }}>
        {(
          [
            ['bp', 'BP (mmHg)'],
            ['sugar', 'Sugar'],
            ['spo2', 'SpO₂ (%)'],
          ] as const
        ).map(([k, label]) => (
          <View key={k} style={{ flex: 1, gap: 4 }}>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {label}
            </T>
            <TextInput
              value={vitals[k]}
              onChangeText={(v) => setVitals((s) => ({ ...s, [k]: v }))}
              keyboardType="numbers-and-punctuation"
              style={styles.input}
              accessibilityLabel={label}
            />
          </View>
        ))}
      </Row>
      {done < tasks.length ? (
        <T variant="labelSm" color={colors.onSurfaceVariant} center>
          Finish all {tasks.length} tasks to complete the shift.
        </T>
      ) : null}

      <Sheet visible={complete} onClose={() => setComplete(false)} title="Shift complete">
        <View style={{ alignItems: 'center', gap: space.sm }}>
          <Icon name="task_alt" size={48} color={colors.primary} />
          <T center>
            Report sent to Minh with vitals BP {vitals.bp}, sugar {vitals.sugar}, SpO₂ {vitals.spo2}%. +542,000₫ will be added to your balance.
          </T>
        </View>
        <Button
          label="Back to home"
          block
          onPress={() => {
            setComplete(false);
            router.dismissTo('/caregiver');
          }}
        />
      </Sheet>
      {sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  task: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 4, minHeight: 52, paddingHorizontal: space.sm, borderRadius: radius.md },
  input: {
    minHeight: 48,
    paddingHorizontal: space.sm + 4,
    borderRadius: radius.base,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
    fontFamily: fonts.mono,
    fontSize: 16,
    color: colors.onSurface,
  },
});
