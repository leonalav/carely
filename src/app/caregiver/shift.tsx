import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Avatar, Badge, Button, Card, HelpButton, IconButton, ProgressBar, Row, Screen, Sheet, TopBar, useInfoSheet } from '@/components/ui';
import { photos } from '@/data/mock';
import { useTodayVisit, vnTime } from '@/lib/care-data';
import { id, write } from '@/lib/store';
import { colors, fonts, radius, space } from '@/theme/tokens';


/** "Active Shift & Checklist". */
export default function ActiveShift() {
  const [info, sheet] = useInfoSheet();
  // Today's visit and checklist are shared: every tick shows up in the family's app.
  const today = useTodayVisit({ caregiverId: 'minh-anh' });
  const tasks = today.tasks.map((t) => ({ id: t.id, label: t.label, time: t.due_time, done: !!t.done_at }));
  const [vitals, setVitals] = useState({ bp: '122/78', sugar: '105', spo2: '98' });
  const [saved, setSaved] = useState<string | null>(null);
  const [complete, setComplete] = useState(false);
  const done = tasks.filter((t) => t.done).length;
  const visit = today.visit;

  const toggle = (taskId: string, isDone: boolean) => {
    if (visit && visit.status === 'scheduled') write('visits', { id: visit.id, status: 'in_progress', check_in_at: new Date().toISOString() });
    write('visit_tasks', { id: taskId, done_at: isDone ? null : new Date().toISOString(), done_by: isDone ? null : 'minh-anh' });
  };

  const saveVitals = () => {
    if (!visit) return;
    const at = new Date().toISOString();
    const [sys, dia] = vitals.bp.split('/').map((x) => Number(x.trim()));
    const base = { patient_id: visit.patient_id, measured_at: at, recorded_by: 'minh-anh', source: 'manual' };
    if (sys && dia) write('vitals', { id: id('v'), kind: 'bp', value1: sys, value2: dia, unit: 'mmHg', ...base });
    if (Number(vitals.sugar)) write('vitals', { id: id('v'), kind: 'sugar', value1: Number(vitals.sugar), value2: null, unit: 'mg/dL', ...base });
    if (Number(vitals.spo2)) write('vitals', { id: id('v'), kind: 'spo2', value1: Number(vitals.spo2), value2: null, unit: '%', ...base });
    setSaved(vnTime(at));
  };

  const finish = () => {
    if (visit) {
      const at = new Date().toISOString();
      write('visits', { id: visit.id, status: 'completed', check_out_at: at, mood: 'good', summary: `Shift completed: ${done}/${tasks.length} tasks. BP ${vitals.bp}, sugar ${vitals.sugar}, SpO₂ ${vitals.spo2}%.` });
      write('notes', { id: id('note'), patient_id: visit.patient_id, visit_id: visit.id, author_id: 'minh-anh', body: `Shift completed. BP ${vitals.bp}, sugar ${vitals.sugar}, SpO₂ ${vitals.spo2}%.`, lang: 'en', created_at: at });
    }
    setComplete(true);
  };

  return (
    <Screen
      header={
        <TopBar
          back="/caregiver"
          title="Active Shift"
          subtitle={visit ? `${today.patient?.short_name ?? 'Mrs. Lan'} • ${vnTime(visit.start_at)} – ${vnTime(visit.end_at)}` : 'No shift today'}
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
          onPress={finish}
        />
      }>
      <Card highlight>
        <Row>
          <Avatar source={photos.lan} size={56} />
          <View style={{ flex: 1, gap: 2 }}>
            <Badge label={visit?.check_in_at ? `GPS verified • ${vnTime(visit.check_in_at)}` : 'Not checked in'} icon="location_on" tone={visit?.check_in_at ? 'success' : 'neutral'} />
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
            onPress={() => toggle(t.id, t.done)}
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
        <T variant="titleMd">Vitals</T>
        {saved ? <Badge label={`Sent to family • ${saved}`} icon="check_circle" /> : <Badge label="Not sent yet" tone="neutral" />}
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
      <Button label="Save vitals" icon="cloud_upload" variant="tonal" block disabled={!visit} onPress={saveVitals} />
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
