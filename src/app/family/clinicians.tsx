import { useState } from 'react';
import { View } from 'react-native';

import { T } from '@/components/text';
import {
  Badge,
  Button,
  Card,
  Chip,
  ChipGroup,
  Disclaimer,
  HelpButton,
  IconTile,
  Row,
  Screen,
  SectionHeader,
  Segmented,
  Sheet,
  TopBar,
  useInfoSheet,
} from '@/components/ui';
import { vnd } from '@/data/mock';
import { colors } from '@/theme/tokens';

type Spec = 'doctor' | 'nurse' | 'physio';
type Mode = 'video' | 'home';

const clinicians: {
  spec: Spec;
  icon: string;
  name: string;
  role: string;
  slot: string;
  about: string;
  fee: Record<Mode, number>;
}[] = [
  {
    spec: 'doctor',
    icon: 'stethoscope',
    name: 'Dr. Pham Van Duc',
    role: 'Geriatrician • Cho Ray Hospital',
    slot: 'Next slot 14:30',
    about: 'Hypertension, diabetes review, prescription adjustments.',
    fee: { video: 350_000, home: 650_000 },
  },
  {
    spec: 'nurse',
    icon: 'vaccines',
    name: 'Nurse Le Hoang Yen',
    role: 'Registered Nurse • Wound & IV care',
    slot: 'Available 16:00',
    about: 'Post-surgery dressing, blood draw, catheter care.',
    fee: { video: 220_000, home: 280_000 },
  },
  {
    spec: 'physio',
    icon: 'physical_therapy',
    name: 'PT Nguyen Duc Khoa',
    role: 'Physiotherapist • Stroke & mobility',
    slot: 'Tomorrow 09:30',
    about: 'Balance training, joint rehab, fall-prevention exercises.',
    fee: { video: 250_000, home: 320_000 },
  },
];

/** "Doctor, Nurse & Physio". */
export default function Clinicians() {
  const [mode, setMode] = useState<Mode>('video');
  const [spec, setSpec] = useState<Spec | 'all'>('all');
  const [booking, setBooking] = useState<(typeof clinicians)[number] | null>(null);
  const [info, sheet] = useInfoSheet();

  return (
    <Screen
      header={
        <TopBar
          back="/family"
          title="Doctor, Nurse & Physio"
          subtitle="Video consult & home visits"
          actions={
            <HelpButton
              onPress={() =>
                info('Clinical Care Help', 'All clinicians hold active Ministry of Health licenses. Notes sync directly to Mrs. Lan’s Health Hub and Document Vault.')
              }
            />
          }
        />
      }>
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { key: 'video', label: 'Video (15m)', icon: 'videocam' },
          { key: 'home', label: 'Home visit (60m)', icon: 'home' },
        ]}
      />
      <ChipGroup>
        <Chip label="All (3)" selected={spec === 'all'} onPress={() => setSpec('all')} />
        <Chip label="Geriatric Doctor" selected={spec === 'doctor'} onPress={() => setSpec('doctor')} />
        <Chip label="Home Nurse" selected={spec === 'nurse'} onPress={() => setSpec('nurse')} />
        <Chip label="Physio" selected={spec === 'physio'} onPress={() => setSpec('physio')} />
      </ChipGroup>

      <SectionHeader title="Available today" />
      {clinicians
        .filter((c) => spec === 'all' || c.spec === spec)
        .map((c) => (
          <Card key={c.name}>
            <Row style={{ alignItems: 'flex-start' }}>
              <IconTile name={c.icon} size={48} />
              <View style={{ flex: 1, gap: 2 }}>
                <Badge label={c.slot} icon="check_circle" />
                <T variant="titleMd">{c.name}</T>
                <T color={colors.onSurfaceVariant}>{c.role}</T>
              </View>
              <T variant="mono" color={colors.primary}>
                {vnd(c.fee[mode])}
              </T>
            </Row>
            <T color={colors.onSurfaceVariant}>{c.about}</T>
            <Button label={`Book ${c.name}`} onPress={() => setBooking(c)} block />
          </Card>
        ))}
      <Disclaimer>Scheduled clinical care, not emergency triage. Emergency: SOS or call 115.</Disclaimer>

      <Sheet
        visible={!!booking}
        onClose={() => setBooking(null)}
        title="Confirm clinical booking"
        subtitle={booking ? `${booking.name} • ${mode === 'video' ? '15m Video consult' : '60m Home visit'}` : ''}>
        <Card tone="low">
          <T>Patient: Mrs. Nguyen Thi Lan (76)</T>
          <T>Fee: {booking ? vnd(booking.fee[mode]) : ''} (MoMo / Split-pay)</T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            Free reschedule or cancel up to 1 hour prior.
          </T>
        </Card>
        <Row>
          <Button label="Cancel" variant="neutral" style={{ flex: 1 }} onPress={() => setBooking(null)} />
          <Button
            label="Confirm booking"
            style={{ flex: 1 }}
            onPress={() => {
              const name = booking?.name ?? '';
              setBooking(null);
              // Let the first sheet finish closing; iOS can't present two modals at once.
              setTimeout(() => info('Booking confirmed', `${name} is booked. You’ll get a reminder 30 minutes before.`), 400);
            }}
          />
        </Row>
      </Sheet>
      {sheet}
    </Screen>
  );
}
