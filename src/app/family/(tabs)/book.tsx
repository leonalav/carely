import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  ChipGroup,
  HelpButton,
  IconButton,
  IconTile,
  Row,
  Screen,
  SectionHeader,
  Segmented,
  Sheet,
  TopBar,
  useInfoSheet,
} from '@/components/ui';
import { useElder } from '@/data/elder-context';
import { caregivers, SUPPORT_LINE, vnd } from '@/data/mock';
import { colors, radius, space } from '@/theme/tokens';

const packages = [
  { key: '2h', label: '2h Hourly', hours: 2 },
  { key: '4h', label: '4h Half-day', hours: 4 },
  { key: '8h', label: '8h Full-day', hours: 8 },
  { key: 'live', label: 'Live-in', hours: 24 },
  { key: 'post', label: 'Post-surgery', hours: 6 },
];

const services = [
  'Post-hospital',
  'Medication',
  'Meal prep',
  'Bathing & hygiene',
  'Medical escort',
  'Dementia care',
  'Physio support',
  'Errands',
];

const payments = [
  { key: 'momo', icon: 'account_balance_wallet', title: 'MoMo E-Wallet', sub: 'Instant • Linked 0903 ••• 812' },
  { key: 'zalo', icon: 'payments', title: 'ZaloPay', sub: 'Fast checkout • 0% fee' },
  { key: 'vnpay', icon: 'qr_code_2', title: 'VNPay QR / Bank Transfer', sub: 'Vietcombank, Techcombank, ATM' },
  { key: 'card', icon: 'credit_card', title: 'Visa / Mastercard', sub: 'Personal •••• 4829' },
  { key: 'plan', icon: 'loyalty', title: 'Care Plan Included Hours', sub: '12h remaining this month' },
  { key: 'cash', icon: 'local_atm', title: 'Cash on arrival', sub: 'Pay caregiver at check-in' },
];

type Step = 'closed' | 'pay' | 'confirming' | 'done';

/** "Caregiver Booking & Matching". */
export default function Book() {
  const { active } = useElder();
  const [info, sheet] = useInfoSheet();
  const [mode, setMode] = useState<'now' | 'scheduled' | 'recurring'>('now');
  const [pkg, setPkg] = useState('4h');
  const [picked, setPicked] = useState<string[]>(['Post-hospital', 'Medication']);
  const [selected, setSelected] = useState(caregivers[0].id);
  const [searching, setSearching] = useState(false);
  const [step, setStep] = useState<Step>('closed');
  const [payment, setPayment] = useState('momo');

  const hours = packages.find((p) => p.key === pkg)!.hours;
  const carer = caregivers.find((c) => c.id === selected)!;
  const price = carer.rate * hours;
  const firstName = carer.name.split(' ').slice(-2).join(' ');

  const toggleService = (s: string) =>
    setPicked((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]));

  const findCaregivers = () => {
    setSearching(true);
    setTimeout(() => setSearching(false), 1800);
  };

  return (
    <Screen
      header={
        <TopBar
          title="Book caregiver"
          subtitle={`For ${active.shortName} • ${active.meta.split(',')[0]}`}
          actions={
            <>
              <IconButton
                name="policy"
                label="Booking policy"
                onPress={() =>
                  info('Booking policy', 'Free cancellation up to 2h before the visit. Every caregiver is eKYC, CCCD and police-clearance verified.')
                }
              />
              <HelpButton onPress={() => info('Booking help', `Call ${SUPPORT_LINE} for help choosing a caregiver.`)} />
            </>
          }
        />
      }
      footer={
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {packages.find((p) => p.key === pkg)!.label} • MoMo / Plan
            </T>
            <T variant="titleLg" style={{ fontVariant: ['tabular-nums'] }}>
              {vnd(price)}
            </T>
          </View>
          <Button label={`Book ${firstName}`} onPress={() => setStep('pay')} />
        </Row>
      }>
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { key: 'now', label: 'Caregiver now' },
          { key: 'scheduled', label: 'Scheduled' },
          { key: 'recurring', label: 'Recurring' },
        ]}
      />
      <Row style={{ justifyContent: 'space-between' }}>
        <Badge
          icon="bolt"
          label={mode === 'now' ? 'Earliest arrival in 20–30 mins' : mode === 'scheduled' ? 'Pick any day in the next 30 days' : 'Same carer, weekly'}
        />
        <Button label="Other city" variant="text" small onPress={() => info('Other city', 'Carely covers Ho Chi Minh City, Hanoi and Da Nang.')} />
      </Row>

      <SectionHeader title="Package & duration" />
      <ChipGroup>
        {packages.map((p) => (
          <Chip key={p.key} label={p.label} selected={p.key === pkg} onPress={() => setPkg(p.key)} />
        ))}
      </ChipGroup>

      <SectionHeader
        title="Services needed"
        action="Match filters"
        onAction={() => info('Match filters', 'Southern dialect • Female caregiver • Auto-backup carer if the first one cancels.')}
      />
      <ChipGroup>
        {services.map((s) => (
          <Chip key={s} label={s} selected={picked.includes(s)} onPress={() => toggleService(s)} />
        ))}
      </ChipGroup>
      <T variant="labelSm" color={colors.onSurfaceVariant}>
        Matched by: Southern dialect • Female • Auto-backup enabled
      </T>

      <Row style={{ justifyContent: 'space-between' }}>
        <View>
          <T variant="titleMd">Top matched caregivers</T>
          <T variant="labelSm" color={colors.primary}>
            3 available nearby
          </T>
        </View>
        <Button label="Find caregivers" icon="person_search" variant="tonal" small onPress={findCaregivers} />
      </Row>

      {searching ? (
        <Card tone="low" style={{ alignItems: 'center' }}>
          <ActivityIndicator color={colors.primary} />
          <T variant="titleMd">Finding caregivers...</T>
          <T color={colors.onSurfaceVariant} center>
            Matching verified carers nearby for {active.shortName}’s visit.
          </T>
          <Badge icon="my_location" label={`${active.meta.split(',')[0]} • 5 km radius`} tone="secondary" />
        </Card>
      ) : (
        caregivers.map((c) => {
          const isSel = c.id === selected;
          return (
            <Card key={c.id} highlight={isSel}>
              <Row style={{ alignItems: 'flex-start' }}>
                <Avatar source={c.photo} size={56} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Row gap={space.xs} style={{ flexWrap: 'wrap' }}>
                    <Badge
                      label={c.preferred ? `Preferred • ${c.match}` : `${c.match} match`}
                      icon={c.preferred ? 'favorite' : 'verified'}
                      tone={c.preferred ? 'success' : 'secondary'}
                    />
                    <T variant="labelSm" color={colors.onSurfaceVariant}>
                      {c.distance}
                    </T>
                  </Row>
                  <T variant="titleMd">{c.name}</T>
                  <T variant="labelSm" color={colors.onSurfaceVariant}>
                    ★ {c.rating} • {c.summary}
                  </T>
                </View>
                <T variant="mono" color={colors.primary}>
                  {c.rate / 1000}k/h
                </T>
              </Row>
              <T color={colors.onSurfaceVariant}>Specialties: {c.specialties}</T>
              <Row>
                <Button
                  label="View profile"
                  variant="neutral"
                  style={{ flex: 1 }}
                  onPress={() => router.push({ pathname: '/family/caregiver/[id]', params: { id: c.id } })}
                />
                <Button
                  label={isSel ? 'Selected' : 'Select'}
                  icon={isSel ? 'check' : undefined}
                  variant={isSel ? 'primary' : 'tonal'}
                  style={{ flex: 1 }}
                  onPress={() => setSelected(c.id)}
                />
              </Row>
            </Card>
          );
        })
      )}

      <Sheet
        visible={step !== 'closed'}
        onClose={() => setStep('closed')}
        title={step === 'pay' ? 'Payment method' : step === 'confirming' ? 'Booking caregiver...' : 'Booking confirmed'}
        subtitle={`${carer.name} • ${packages.find((p) => p.key === pkg)!.label}`}>
        {step === 'pay' ? (
          <>
            <Card tone="low">
              <Row style={{ justifyContent: 'space-between' }}>
                <T variant="labelSm" color={colors.onSurfaceVariant}>
                  Free cancellation up to 2h prior
                </T>
                <T variant="titleLg">{vnd(price)}</T>
              </Row>
            </Card>
            {payments.map((p) => {
              const on = p.key === payment;
              return (
                <Pressable
                  key={p.key}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  onPress={() => setPayment(p.key)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.sm,
                    padding: space.sm,
                    borderRadius: radius.lg,
                    borderWidth: on ? 2 : 1,
                    borderColor: on ? colors.primary : colors.outlineVariant,
                  }}>
                  <IconTile name={p.icon} tone={on ? 'success' : 'neutral'} />
                  <View style={{ flex: 1 }}>
                    <T variant="labelMd">{p.title}</T>
                    <T variant="labelSm" color={colors.onSurfaceVariant}>
                      {p.sub}
                    </T>
                  </View>
                  <Icon name={on ? 'radio_button_checked' : 'radio_button_unchecked'} color={on ? colors.primary : colors.onSurfaceVariant} />
                </Pressable>
              );
            })}
            <Row>
              <Button label="Cancel" variant="neutral" style={{ flex: 1 }} onPress={() => setStep('closed')} />
              <Button label="Pay & Confirm" style={{ flex: 1 }} onPress={() => setStep('confirming')} />
            </Row>
          </>
        ) : step === 'confirming' ? (
          <>
            <Card tone="low" style={{ alignItems: 'center' }}>
              <ActivityIndicator color={colors.primary} />
              <T variant="titleMd">Awaiting caregiver confirmation</T>
              <T color={colors.onSurfaceVariant} center>
                Confirming {carer.name} and locking an auto-backup carer.
              </T>
            </Card>
            <Row>
              <Icon name="check_circle" color={colors.primary} />
              <T>Payment hold verified</T>
            </Row>
            <Row>
              <Icon name="sync" color={colors.onSurfaceVariant} />
              <T>Sending care plan to {carer.name}</T>
            </Row>
            <Row>
              <Button label="Cancel request" variant="neutral" style={{ flex: 1 }} onPress={() => setStep('closed')} />
              <Button label="Confirm now" style={{ flex: 1 }} onPress={() => setStep('done')} />
            </Row>
          </>
        ) : (
          <>
            <Card tone="success" style={{ alignItems: 'center' }}>
              <Icon name="event_available" size={40} color={colors.onSuccessContainer} />
              <T variant="titleMd" color={colors.onSuccessContainer} center>
                {carer.name} is booked for {active.shortName}
              </T>
              <T color={colors.onSuccessContainer}>{vnd(price)} • paid with {payments.find((p) => p.key === payment)!.title}</T>
            </Card>
            <Button
              label="Track live visit"
              onPress={() => {
                setStep('closed');
                router.push('/family/visit');
              }}
              block
            />
          </>
        )}
      </Sheet>
      {sheet}
    </Screen>
  );
}
