import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { T } from '@/components/text';
import { Avatar, Badge, Button, Card, HelpButton, IconTile, Row, SectionHeader, Screen, TopBar, useInfoSheet } from '@/components/ui';
import { VoiceSheet } from '@/components/voice';
import { photos } from '@/data/mock';
import { colors, radius, space } from '@/theme/tokens';

const album = [
  { src: photos.familyTet, title: 'Family Tet Gathering', caption: 'Minh, Mai, and grandchildren smiling together at home in District 3.' },
  { src: photos.lan, title: 'Morning Walk in Tao Dan', caption: 'Fresh air and morning sunlight after breakfast with Minh Anh.' },
  { src: photos.minh, title: 'Minh’s Sunday Visit', caption: '“See you Sunday morning, Mom! Bringing fresh fruit from District 1.”' },
];

const notes = [
  { id: 'minh', who: 'Minh (Son)', text: '“Mom, we’re visiting this Sunday with the kids!”', dur: '0:18', isNew: true },
  { id: 'mai', who: 'Mai (Daughter-in-law)', text: '“I bought your favorite lotus tea for Sunday.”', dur: '0:12', isNew: false },
];

/** "Family Album & Messages". */
export default function FamilyBoard() {
  const [info, sheet] = useInfoSheet(true);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [sent, setSent] = useState<string[]>([]);
  const p = album[idx];
  const step = (d: number) => setIdx((i) => (i + d + album.length) % album.length);

  return (
    <Screen
      large
      header={
        <TopBar
          large
          back="/elderly"
          title="Family Board"
          subtitle="2 new voice notes • 12 photos"
          actions={<HelpButton large onPress={() => info('24/7 Carely Support', 'Tap Play to hear voice notes, or use Previous and Next photo to browse family memories.')} />}
        />
      }>
      <SectionHeader large title="Voice messages" />
      {notes.map((n) => (
        <Card key={n.id} highlight={n.isNew}>
          <Row>
            {n.id === 'minh' ? <Avatar source={photos.minh} size={56} /> : <IconTile name="face_3" />}
            <View style={{ flex: 1 }}>
              <T variant="titleMd">{n.who}</T>
              {n.isNew ? <Badge label="New" icon="mark_chat_unread" /> : null}
            </View>
          </Row>
          <T variant="bodyLg">{n.text}</T>
          <Button
            large
            block
            variant={playing === n.id ? 'tonal' : 'primary'}
            icon={playing === n.id ? 'pause' : 'play_arrow'}
            label={playing === n.id ? `Playing (${n.dur})` : `Play voice note (${n.dur})`}
            onPress={() => setPlaying((cur) => (cur === n.id ? null : n.id))}
          />
        </Card>
      ))}

      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="titleLg">Photo album</T>
        <T variant="labelLg" color={colors.onSurfaceVariant}>
          {idx + 1} of {album.length}
        </T>
      </Row>
      <Card padding={0}>
        <Image source={p.src} style={styles.photo} accessibilityLabel={p.title} />
        <View style={{ padding: space.md, gap: space.sm }}>
          <T variant="titleLg">{p.title}</T>
          <T variant="bodyLg" color={colors.onSurfaceVariant}>
            {p.caption}
          </T>
          <Row>
            <Button large label="Previous" icon="chevron_left" variant="neutral" style={{ flex: 1 }} onPress={() => step(-1)} />
            <Button large label="Next photo" iconRight="chevron_right" style={{ flex: 1 }} onPress={() => step(1)} />
          </Row>
        </View>
      </Card>

      <Button
        large
        block
        icon="mic"
        variant="tonal"
        label="Send voice reply to family"
        onPress={() => setRecording(true)}
      />
      {sent.map((m, i) => (
        <Card key={i} tone="success">
          <T variant="labelMd" color={colors.primary}>
            Sent to Minh & Mai ✓
          </T>
          <T variant="bodyLg">“{m}”</T>
        </Card>
      ))}
      <VoiceSheet
        large
        language="vi"
        visible={recording}
        onClose={() => setRecording(false)}
        title="Nói lời nhắn cho gia đình"
        onResult={(t) => setSent((s) => [...s, t])}
      />
      {sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 240, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
});
