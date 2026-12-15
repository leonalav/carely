import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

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
  Row,
  Screen,
  SectionHeader,
  Segmented,
  TopBar,
  useInfoSheet,
} from '@/components/ui';
import { photos, SUPPORT_LINE } from '@/data/mock';
import { colors, radius, space } from '@/theme/tokens';

const initialTasks = [
  { title: 'Morning vitals check (BP 124/78, SpO₂ 98%)', when: 'Completed at 09:10 AM', done: true },
  { title: 'Morning medication with water', when: 'Completed at 09:20 AM', done: true },
  { title: 'Prepare low-salt soft breakfast', when: 'Completed at 09:45 AM', done: true },
  { title: '15-min assisted indoor walk', when: 'Completed at 10:15 AM', done: true },
  { title: 'Light housekeeping & fresh linens', when: 'In progress', done: false },
  { title: 'Noon medication & lunch', when: 'Scheduled at 12:00 PM', done: false },
];

/** "Live Visit & Summary Report". */
export default function LiveVisit() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<'live' | 'summary'>(params.tab === 'summary' ? 'summary' : 'live');
  const [info, sheet] = useInfoSheet();
  const done = initialTasks.filter((t) => t.done).length;

  return (
    <Screen
      header={
        <TopBar
          back="/family"
          title="Live visit & report"
          subtitle="Mrs. Lan (76) • 09:00–13:00"
          actions={
            <>
              <IconButton name="share" label="Share" onPress={() => info('Share live visit', 'Send a live tracking link to your family members.')} />
              <HelpButton compact onPress={() => info('Live visit help', `Call ${SUPPORT_LINE} if anything looks wrong.`)} />
            </>
          }
        />
      }>
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { key: 'live', label: 'Live visit' },
          { key: 'summary', label: 'Visit summary' },
        ]}
      />
      {tab === 'live' ? (
        <>
          <Card highlight>
            <Row style={{ alignItems: 'flex-start' }}>
              <Avatar source={photos.minhAnh} size={52} />
              <View style={{ flex: 1, gap: 2 }}>
                <Row gap={space.xs}>
                  <Badge label="In progress" icon="verified_user" />
                  <Badge label="GPS verified" tone="secondary" />
                </Row>
                <T variant="titleMd">Tran Minh Anh • Preferred</T>
                <T variant="labelSm" color={colors.onSurfaceVariant}>
                  Checked in 09:02 AM • Photo & QR
                </T>
              </View>
              <IconButton
                name="emergency"
                label="Emergency"
                tone="danger"
                onPress={() => info('Emergency during visit', 'Alerts Minh Anh, the family and Carely’s response team. For a medical emergency call 115.')}
              />
            </Row>
            <MapPlaceholder />
            <Row>
              <Button label="Video call" icon="videocam" variant="neutral" style={{ flex: 1 }} onPress={() => info('Video call', 'Calling Tran Minh Anh…')} />
              <Button label="Chat" icon="chat" variant="neutral" style={{ flex: 1 }} onPress={() => info('Chat', 'Opens a chat with Tran Minh Anh.')} />
            </Row>
          </Card>

          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="titleMd">Task checklist</T>
            <Badge label={`${done}/${initialTasks.length} completed`} tone="secondary" />
          </Row>
          <Card>
            {initialTasks.map((t) => (
              <Row key={t.title} style={{ alignItems: 'flex-start' }}>
                <Icon name={t.done ? 'check_circle' : 'radio_button_unchecked'} color={t.done ? colors.primary : colors.onSurfaceVariant} />
                <View style={{ flex: 1 }}>
                  <T variant="labelMd" style={t.done ? { color: colors.onSurfaceVariant } : undefined}>
                    {t.title}
                  </T>
                  <T variant="labelSm" color={t.done ? colors.onSurfaceVariant : colors.warning}>
                    {t.when}
                  </T>
                </View>
              </Row>
            ))}
          </Card>

          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="titleMd">Latest caregiver update</T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              10:20 AM
            </T>
          </Row>
          <Card tone="low">
            <T>
              “Mrs. Lan finished her full breakfast and walked comfortably with her walker for 15 minutes. No dizziness reported.”
            </T>
            <Row style={{ justifyContent: 'space-between' }}>
              <Badge label="2 consented photos" icon="photo_camera" tone="secondary" />
              <Button label="View photos" variant="text" onPress={() => info('Visit photos', '2 photos shared with Mrs. Lan’s consent.')} />
            </Row>
          </Card>
        </>
      ) : (
        <Summary onInfo={info} />
      )}
      {sheet}
    </Screen>
  );
}

function MapPlaceholder() {
  return (
    <View style={styles.map} accessibilityLabel="Live map of the visit location">
      <View style={[styles.road, { top: '35%', left: 0, right: 0, height: 10 }]} />
      <View style={[styles.road, { left: '60%', top: 0, bottom: 0, width: 10 }]} />
      <View style={styles.pulse} />
      <View style={styles.pin}>
        <Icon name="home" size={18} color={colors.onPrimary} />
      </View>
      <View style={styles.mapLabel}>
        <T variant="labelSm">Mrs. Lan • District 3</T>
        <T variant="labelSm" color={colors.onSurfaceVariant}>
          Check-in: 12m accuracy
        </T>
      </View>
    </View>
  );
}

function Summary({ onInfo }: { onInfo: (t: string, b: string) => void }) {
  const [stars, setStars] = useState(5);
  const [tip, setTip] = useState<string | null>(null);
  return (
    <>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="titleMd">Visit overview</T>
        <Badge label="All clear" icon="check_circle" />
      </Row>
      <View style={styles.grid}>
        {[
          ['Mood', 'Great & calm'],
          ['Meals', '100% finished'],
          ['Medication', '2/2 taken'],
          ['Activities', '15m walk'],
        ].map(([k, v]) => (
          <Card key={k} style={{ flexBasis: '47%', flexGrow: 1 }}>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {k}
            </T>
            <T variant="titleMd">{v}</T>
          </Card>
        ))}
      </View>

      <SectionHeader title="Vitals recorded" />
      <Row style={{ alignItems: 'stretch' }}>
        {[
          ['BP', '124/78'],
          ['Sugar', '108'],
          ['SpO₂', '98%'],
        ].map(([k, v]) => (
          <Card key={k} style={{ flex: 1 }} padding={space.sm}>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {k}
            </T>
            <T variant="titleLg">{v}</T>
          </Card>
        ))}
      </Row>

      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="titleMd">Rate & tip Minh Anh</T>
        <Button
          label="Report concern"
          variant="text"
          onPress={() => onInfo('Report a concern', 'Tell us what happened. A care manager reviews every report within 2 hours.')}
        />
      </Row>
      <Card>
        <Row style={{ justifyContent: 'center' }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} stars`} onPress={() => setStars(n)} style={{ padding: 4 }}>
              <Icon name={n <= stars ? 'star' : 'star_border'} size={36} color={n <= stars ? colors.warning : colors.outline} />
            </Pressable>
          ))}
        </Row>
        <ChipGroup>
          {['Tip 20k₫', 'Tip 50k₫', 'Tip 100k₫'].map((t) => (
            <Chip key={t} label={t} selected={tip === t} onPress={() => setTip(tip === t ? null : t)} />
          ))}
        </ChipGroup>
        <Button
          label={tip ? `Send rating & ${tip.toLowerCase()}` : 'Send rating'}
          onPress={() => onInfo('Thank you!', `Your ${stars}-star rating${tip ? ` and ${tip.replace('Tip ', '')} tip` : ''} was sent to Minh Anh.`)}
          block
        />
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  map: {
    height: 150,
    borderRadius: radius.md,
    backgroundColor: '#E3EDE2',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  road: { position: 'absolute', backgroundColor: colors.surfaceLowest },
  pulse: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.inversePrimary,
    opacity: 0.45,
  },
  pin: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.surfaceLowest,
  },
  mapLabel: {
    position: 'absolute',
    left: space.sm,
    bottom: space.sm,
    backgroundColor: colors.surfaceLowest,
    borderRadius: radius.sm,
    paddingHorizontal: space.sm,
    paddingVertical: 4,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
