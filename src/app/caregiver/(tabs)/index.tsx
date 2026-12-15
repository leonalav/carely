import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CaregiverHeader } from '@/components/caregiver-header';
import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Avatar, Badge, Button, Card, Grid, IconButton, Row, SectionHeader, Screen, Sheet, useInfoSheet } from '@/components/ui';
import { jobs } from '@/data/jobs';
import { VoiceSheet } from '@/components/voice';
import { ackAlert, useCaregiverJobs, useOpenAlerts, useTodayVisit, vnTime } from '@/lib/care-data';
import { write } from '@/lib/store';
import { photos, vnd } from '@/data/mock';
import { colors, radius, space } from '@/theme/tokens';

const modules = [
  { icon: 'badge', title: 'eKYC & Docs', sub: 'CCCD & certs', body: 'CCCD chip eKYC verified via VNeID. Police clearance active, renew in 8 months.' },
  { icon: 'school', title: 'Learning', sub: 'CPR & quizzes', body: 'Dementia Care Module 3 is 15 minutes from done. Finish it to reach Level 3.' },
  { icon: 'calendar_month', title: 'Zones & Days', sub: 'Availability', body: 'Zones: District 1, District 3, Phu Nhuan. Available Mon–Sat, 07:00–21:00.' },
  { icon: 'receipt_long', title: 'Tax & Payouts', sub: 'Tax & fees', body: '12% platform fee on base pay. 4.5% PIT withheld. Tips are 100% yours.' },
  { icon: 'forum', title: 'Peer Forum', sub: 'Support & tips', body: '312 caregivers online. Top thread: “Calming sundowning in the evening”.' },
  { icon: 'health_and_safety', title: 'Safety & Ins.', sub: 'Unsafe site', body: 'Report an unsafe site or incident. You are covered by Carely accident insurance on every shift.' },
];

/** "Caregiver Home". */
export default function CaregiverHome() {
  const [info, sheet] = useInfoSheet();
  const [online, setOnline] = useState(true);
  // Shared data: what the family booked and what's happening today.
  const today = useTodayVisit({ caregiverId: 'minh-anh' });
  const myJobs = useCaregiverJobs('minh-anh').filter((j) => j.booking);
  const alerts = useOpenAlerts();
  const checkedIn = !!today.visit?.check_in_at;
  const [accepted, setAccepted] = useState(false);
  const [sos, setSos] = useState(false);
  const [dictating, setDictating] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const urgent = jobs[0];

  return (
    <Screen
      header={
        <CaregiverHeader
          onSafety={() => setSos(true)}
          onHelp={() => info('Carely caregiver support', 'Call 1900 6868 any time. Use the shield for a safety SOS during a shift.')}
        />
      }>
      {alerts.map((a) => (
        <Card key={a.id} style={{ borderColor: colors.error, backgroundColor: colors.errorContainer }}>
          <Row>
            <Icon name="emergency" color={colors.error} />
            <View style={{ flex: 1 }}>
              <T variant="titleMd" color={colors.onErrorContainer}>
                {a.kind === 'sos' ? `SOS from ${a.who}` : 'Alert'} • {vnTime(a.created_at)}
              </T>
              <T variant="labelSm" color={colors.onErrorContainer}>
                {a.body}
              </T>
            </View>
          </Row>
          <Button label="I’m on my way" icon="directions_run" variant="danger" small block onPress={() => ackAlert(a.id, 'minh-anh')} />
        </Card>
      ))}
      <Row style={{ alignItems: 'stretch' }}>
        <Card tone={online ? 'success' : 'low'} onPress={() => setOnline((o) => !o)} style={{ flex: 1 }} padding={space.sm + 4}>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            Dispatch status
          </T>
          <Row gap={space.xs}>
            <T variant="labelLg" style={{ flex: 1 }}>
              {online ? 'Online • Auto' : 'Offline'}
            </T>
            <Icon name={online ? 'toggle_on' : 'toggle_off'} size={32} color={online ? colors.primary : colors.outline} />
          </Row>
        </Card>
        <Card tone="low" style={{ flex: 1 }} padding={space.sm + 4} onPress={() => info('Shift & rest', 'You have worked 4.5h today. Carely caps shifts at 8h a day with a 10h rest between shifts to prevent burnout.')}>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            Shift & rest
          </T>
          <Row gap={space.xs}>
            <T variant="labelLg" style={{ flex: 1 }}>
              4.5h / 8h max
            </T>
            <Icon name="bedtime" color={colors.tertiary} />
          </Row>
        </Card>
      </Row>

      <SectionHeader title="Active shift" action="Shift history" href="/caregiver/history" />
      <Card highlight>
        <Row>
          <Avatar source={photos.lan} size={52} />
          <View style={{ flex: 1, gap: 2 }}>
            <Row gap={space.xs}>
              <T variant="labelMd" color={colors.primary}>
                09:00 – 13:00
              </T>
              <Badge
                label={checkedIn ? `Checked in ${vnTime(today.visit?.check_in_at)}` : today.visit ? `Starts ${vnTime(today.visit.start_at)}` : 'No shift today'}
                icon="schedule"
                tone={checkedIn ? 'success' : 'warning'}
              />
            </Row>
            <T variant="titleMd">Mrs. Nguyen Thi Lan (76)</T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              214 Pasteur, Ward 6, District 3
            </T>
          </View>
          <IconButton name="directions" label="Directions" tone="primary" onPress={() => info('Directions', '1.2 km • 6 min by motorbike via Nam Ky Khoi Nghia.')} />
        </Row>
        <View style={styles.notes}>
          <T variant="labelMd">Care plan & handover notes</T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            Post-hospital recovery • Mild knee arthritis • Low-salt diet • Speaks Southern Vietnamese.
          </T>
        </View>
        <Row>
          <Button
            label={checkedIn ? 'Checked in' : 'Check in'}
            icon={checkedIn ? 'check_circle' : 'photo_camera'}
            disabled={checkedIn || !today.visit}
            style={{ flex: 1 }}
            onPress={() => {
              if (today.visit) write('visits', { id: today.visit.id, status: 'in_progress', check_in_at: new Date().toISOString() });
              info('Checked in', 'GPS verified at 214 Pasteur and selfie captured. The family has been notified.');
            }}
          />
          <Button label={`Tasks (${today.done}/${today.total})`} icon="checklist" variant="tonal" style={{ flex: 1 }} href="/caregiver/shift" />
        </Row>
        <Row gap={space.xs}>
          {[
            { icon: 'monitor_heart', label: 'Vitals' },
            { icon: 'speech_to_text', label: 'VN Note' },
            { icon: 'swap_horiz', label: 'Handover' },
            { icon: 'report_problem', label: 'Incident' },
          ].map((t) => (
            <Pressable key={t.label} style={styles.tool} onPress={() => (t.label === 'Vitals' ? router.push('/caregiver/shift') : t.label === 'VN Note' ? setDictating(true) : info(t.label, `${t.label} for Mrs. Lan’s shift. Speak in Vietnamese, Carely transcribes it into the family report.`))}>
              <Icon name={t.icon} size={22} color={t.label === 'Incident' ? colors.error : colors.primary} />
              <T variant="labelSm">{t.label}</T>
            </Pressable>
          ))}
        </Row>
        {notes.map((n, i) => (
          <View key={i} style={styles.notes}>
            <T variant="labelSm" color={colors.primary}>
              Voice note • added to family report
            </T>
            <T variant="labelMd">{n}</T>
          </View>
        ))}
      </Card>
      <VoiceSheet
        language="vi"
        visible={dictating}
        onClose={() => setDictating(false)}
        title="VN Note • speak in Vietnamese"
        onResult={(t) => setNotes((n) => [...n, t])}
      />

      <Card tone="primary">
        <T variant="labelSm" color={colors.onPrimary}>
          This week • Net after 12% fee
        </T>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="headlineLg" color={colors.onPrimary}>
            4,850,000₫
          </T>
          <Button label="Withdraw" variant="inverse" small href="/caregiver/earnings" />
        </Row>
        <T variant="labelMd" color={colors.inversePrimary}>
          +350,000₫ surge bonus
        </T>
      </Card>

      {myJobs.length ? (
        <>
          <SectionHeader title={`New bookings (${myJobs.length})`} />
          {myJobs.map((j) => (
            <Card key={j.id} highlight>
              <Row>
                <Icon name="event_available" color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <T variant="titleMd">
                    {j.patient?.short_name} • {new Date(new Date(j.start_at).getTime() + 7 * 3600000).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}
                  </T>
                  <T variant="labelSm" color={colors.onSurfaceVariant}>
                    {vnTime(j.start_at)}–{vnTime(j.end_at)} • booked by {j.requestedBy?.short_name ?? 'family'} • {vnd(j.price_vnd ?? 0)}
                  </T>
                </View>
                <Badge label="Confirmed" icon="check" />
              </Row>
            </Card>
          ))}
        </>
      ) : null}

      <SectionHeader title="Urgent & nearby jobs" action="See all (6)" href="/caregiver/jobs" />
      <Card highlight="warning">
        <Badge label="Urgent +25% surge" icon="priority_high" tone="error" />
        <T variant="titleMd">{urgent.title}</T>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="labelSm" color={colors.onSurfaceVariant} style={{ flex: 1 }}>
            {urgent.where}
          </T>
          <T variant="mono">{vnd(urgent.pay)}</T>
        </Row>
        <Row>
          <Button label="Browse more" variant="neutral" style={{ flex: 1 }} href="/caregiver/jobs" />
          <Button label={accepted ? 'Accepted' : 'Accept shift'} icon={accepted ? 'check' : undefined} disabled={accepted} style={{ flex: 1 }} onPress={() => setAccepted(true)} />
        </Row>
      </Card>

      <SectionHeader title="Career, verification & safety" />
      <Grid columns={3}>
        {modules.map((m) => (
          <Card key={m.title} padding={space.sm + 4} onPress={() => (m.title === 'Learning' ? router.navigate('/caregiver/growth') : info(m.title, m.body))}>
            <Icon name={m.icon} color={colors.primary} />
            <T variant="labelMd" numberOfLines={1}>
              {m.title}
            </T>
            <T variant="labelSm" color={colors.onSurfaceVariant} numberOfLines={1}>
              {m.sub}
            </T>
          </Card>
        ))}
      </Grid>

      <Button label="Switch role" variant="text" icon="swap_horiz" onPress={() => router.replace('/')} />

      <Sheet visible={sos} onClose={() => setSos(false)} title="Safety SOS">
        <T color={colors.onSurfaceVariant}>Share your live location with Carely safety team and call for help. Use this if you feel unsafe at a visit.</T>
        <Button label="Call Carely safety" icon="call" variant="danger" block onPress={() => setSos(false)} />
        <Button label="Cancel" variant="neutral" block onPress={() => setSos(false)} />
      </Sheet>
      {sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  notes: { padding: space.sm + 4, borderRadius: radius.md, backgroundColor: colors.surfaceLow, gap: 2 },
  tool: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
});
