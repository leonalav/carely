import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { T } from '@/components/text';
import {
  Avatar,
  Badge,
  Button,
  Card,
  HelpButton,
  ListItem,
  Row,
  Screen,
  SectionHeader,
  TopBar,
  useInfoSheet,
} from '@/components/ui';
import { caregivers, vnd } from '@/data/mock';
import { colors, space } from '@/theme/tokens';

/** "Caregiver Profile". */
export default function CaregiverProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = caregivers.find((x) => x.id === id) ?? caregivers[0];
  const [info, sheet] = useInfoSheet();
  const first = c.name.split(' ').slice(-2).join(' ');

  return (
    <Screen
      header={
        <TopBar
          back="/family/book"
          title="Caregiver Profile"
          subtitle={`${c.summary.split(' • ')[0]} • eKYC + CCCD verified`}
          actions={<HelpButton onPress={() => info('About verification', 'Every Carely caregiver passes eKYC, CCCD and police clearance checks.')} />}
        />
      }>
      <Card style={{ alignItems: 'center' }}>
        <Avatar source={c.photo} size={96} />
        <Row gap={space.xs}>
          {c.preferred ? <Badge label="Preferred" icon="favorite" /> : <Badge label={`${c.match} match`} icon="verified" tone="secondary" />}
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            {c.distance}
          </T>
        </Row>
        <T variant="headlineMd">{c.name}</T>
        <T color={colors.onSurfaceVariant}>
          {c.rating.split(' ')[0]} ★ {c.rating.split(' ')[1]} reviews • {vnd(c.rate)}/h
        </T>
        <Row style={{ alignSelf: 'stretch', justifyContent: 'space-around', paddingVertical: space.sm }}>
          <Stat value="142" label="Shifts" />
          <Stat value="99%" label="On-time" />
          <Stat value="5 yrs" label="Experience" />
        </Row>
        <Row style={{ alignSelf: 'stretch' }}>
          <Button label={`Book ${first}`} style={{ flex: 1 }} onPress={() => router.navigate('/family/book')} />
          <Button label="Message" icon="chat" variant="neutral" style={{ flex: 1 }} onPress={() => info(`Message ${first}`, 'Opens a chat with the caregiver.')} />
        </Row>
      </Card>

      <SectionHeader title="Verified credentials" />
      <ListItem icon="verified_user" iconTone="success" title="CCCD & Police Clearance" subtitle="Verified by Carely Trust & Safety" />
      <ListItem icon="medical_services" title="Nursing Level 2 • HCMC Univ. Medical" subtitle={c.specialties} />
      <ListItem icon="translate" title="Southern Vietnamese & English" subtitle="Warm companion tone for seniors" />

      <SectionHeader title="Recent family reviews" />
      <Review who="Minh (Mrs. Lan’s son)" when="5.0 ★ • Yesterday" text="“Arrived 5 minutes early, logged blood pressure clearly, and my mom felt very comfortable.”" />
      <Review who="Chi Linh (District 3)" when="5.0 ★ • 4 days ago" text="“Very patient during Cho Ray follow-up and helped prepare soft low-salt soup.”" />
      {sheet}
    </Screen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <T variant="titleLg">{value}</T>
      <T variant="labelSm" color={colors.onSurfaceVariant}>
        {label}
      </T>
    </View>
  );
}

function Review({ who, when, text }: { who: string; when: string; text: string }) {
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="labelMd">{who}</T>
        <T variant="labelSm" color={colors.onSurfaceVariant}>
          {when}
        </T>
      </Row>
      <T color={colors.onSurfaceVariant}>{text}</T>
    </Card>
  );
}
