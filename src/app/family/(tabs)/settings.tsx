import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AiConnection } from '@/components/ai-settings';
import { LensScanner } from '@/components/lens-scanner';
import { T } from '@/components/text';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Divider,
  Field,
  HelpButton,
  IconButton,
  IconTile,
  ListItem,
  Row,
  Screen,
  SectionHeader,
  Segmented,
  Sheet,
  Toggle,
  TopBar,
  useInfoSheet,
} from '@/components/ui';
import { photos, SUPPORT_LINE } from '@/data/mock';
import { colors } from '@/theme/tokens';

/** "Family Settings". */
export default function Settings() {
  const [info, sheet] = useInfoSheet();
  const [profile, setProfile] = useState({
    name: 'Nguyen Hoang Minh',
    phone: '+84 903 456 812',
    email: 'minh.nguyen@carely.vn',
  });
  const [draft, setDraft] = useState(profile);
  const [editing, setEditing] = useState(false);
  const [cccd, setCccd] = useState(false);
  const [cccdNum, setCccdNum] = useState('');
  const [cccdScan, setCccdScan] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('light');
  const [lang, setLang] = useState<'EN' | 'VI'>('EN');
  const [toggles, setToggles] = useState({
    largeText: false,
    sos: true,
    checkin: true,
    zalo: false,
    biometric: true,
  });
  const flip = (k: keyof typeof toggles) => (v: boolean) => setToggles({ ...toggles, [k]: v });

  return (
    <Screen
      header={
        <TopBar
          title="Settings"
          subtitle="Account, CCCD & theme"
          leading={<IconTile name="settings" tone="secondary" />}
          actions={
            <>
              <IconButton name="emergency" label="Emergency SOS" tone="danger" onPress={() => info('Emergency SOS', 'For a medical emergency call 115.')} />
              <HelpButton onPress={() => info('Settings help', `Call ${SUPPORT_LINE} anytime.`)} />
            </>
          }
        />
      }>
      <Card>
        <Row style={{ alignItems: 'flex-start' }}>
          <Avatar source={photos.minh} size={56} />
          <View style={{ flex: 1 }}>
            <T variant="titleMd">{profile.name}</T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {profile.phone}
            </T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {profile.email}
            </T>
          </View>
          <Button
            label="Edit"
            icon="edit"
            variant="neutral"
            small
            onPress={() => {
              setDraft(profile);
              setEditing(true);
            }}
          />
        </Row>
        <Row style={{ flexWrap: 'wrap' }}>
          <Badge label="Role: Primary Payer & Decision-Maker" tone="secondary" />
          <Badge label="District 3, HCMC" tone="neutral" />
        </Row>
      </Card>

      <SectionHeader title="Identity & CCCD (Vietnam)" />
      <Card>
        <Row>
          <IconTile name="badge" />
          <View style={{ flex: 1 }}>
            <T variant="titleMd">Citizen ID (CCCD)</T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              Chip-verified • VNeID synced
            </T>
          </View>
          <Badge label="Verified" icon="verified" />
        </Row>
        <KeyValue k="CCCD Number" v="0790 92•• ••48" />
        <KeyValue k="Date of Birth" v="14/05/1992" />
        <KeyValue k="Registered Address" v="Vo Van Tan, Ward 6, District 3, HCMC" />
        <Button label="Re-verify or update CCCD" icon="contactless" variant="tonal" onPress={() => setCccd(true)} block />
      </Card>

      <SectionHeader title="Appearance & language" />
      <Card>
        <T variant="labelMd">Theme mode</T>
        <Segmented
          value={theme}
          onChange={setTheme}
          options={[
            { key: 'light', label: 'Light', icon: 'light_mode' },
            { key: 'dark', label: 'Dark', icon: 'dark_mode' },
            { key: 'system', label: 'System', icon: 'contrast' },
          ]}
        />
        <Divider />
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <T variant="labelMd">App language</T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {lang === 'EN' ? 'English (Vietnam region)' : 'Tiếng Việt'}
            </T>
          </View>
          <Button
            label={lang === 'EN' ? 'Switch to VI' : 'Switch to EN'}
            variant="neutral"
            small
            onPress={() => setLang(lang === 'EN' ? 'VI' : 'EN')}
          />
        </Row>
        <Divider />
        <Toggle icon="format_size" label="Large text & high contrast" hint="Boost readability across screens" value={toggles.largeText} onChange={flip('largeText')} />
      </Card>

      <SectionHeader title="Notifications & alerts" />
      <Card>
        <Toggle label="SOS & abnormal vitals" hint="Critical push + priority ring" value={toggles.sos} onChange={flip('sos')} />
        <Divider />
        <Toggle label="Caregiver check-in & GPS" hint="Arrival, photo proof & summary" value={toggles.checkin} onChange={flip('checkin')} />
        <Divider />
        <Toggle label="Zalo OA backup alerts" hint="Send missed-med alerts via Zalo" value={toggles.zalo} onChange={flip('zalo')} />
      </Card>

      <SectionHeader title="Carely AI" />
      <AiConnection />

      <SectionHeader title="Privacy & security" />
      <Card>
        <Toggle icon="fingerprint" label="Biometric sign-in" hint="Face ID / Touch ID" value={toggles.biometric} onChange={flip('biometric')} />
      </Card>
      <ListItem
        icon="link"
        title="Linked sign-in methods"
        subtitle="Phone OTP, Zalo, Apple ID"
        chevron
        onPress={() => info('Linked sign-in methods', 'Phone OTP (primary), Zalo and Apple ID are linked to this account.')}
      />
      <ListItem
        icon="gavel"
        title="Terms, privacy & data"
        subtitle="Decree 13 PDPL compliant • v2.4.1"
        chevron
        onPress={() => info('Terms, privacy & data', 'Your family’s health data is encrypted and handled under Vietnam’s Decree 13/2023 on personal data protection.')}
      />

      <Button label="Sign out" icon="logout" variant="outline" onPress={() => router.replace('/')} block />
      <Button
        label="Delete account"
        variant="text"
        onPress={() => info('Delete account', 'This permanently removes your profile, care history and documents after a 30-day grace period.')}
      />

      <Sheet visible={editing} onClose={() => setEditing(false)} title="Edit profile">
        <Field label="Full name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
        <Field label="Phone number" value={draft.phone} onChange={(phone) => setDraft({ ...draft, phone })} keyboard="phone-pad" />
        <Field label="Email" value={draft.email} onChange={(email) => setDraft({ ...draft, email })} keyboard="email-address" />
        <Button
          label="Save changes"
          block
          onPress={() => {
            setProfile(draft);
            setEditing(false);
          }}
        />
      </Sheet>
      <CccdSheet
        visible={cccd}
        onClose={() => setCccd(false)}
        num={cccdNum}
        setNum={setCccdNum}
        onScan={() => {
          // iOS shows one modal at a time: close the sheet before opening the camera.
          setCccd(false);
          setTimeout(() => setCccdScan(true), 400);
        }}
      />
      <LensScanner
        visible={cccdScan}
        mode="id-card"
        onClose={() => {
          setCccdScan(false);
          setTimeout(() => setCccd(true), 400);
        }}
        onDone={(r) => {
          setCccdNum(r.value.replace(/\D/g, '').slice(0, 12));
          setCccdScan(false);
          setTimeout(() => setCccd(true), 400);
        }}
      />
      {sheet}
    </Screen>
  );
}

function CccdSheet({
  visible,
  onClose,
  num,
  setNum,
  onScan,
}: {
  visible: boolean;
  onClose: () => void;
  num: string;
  setNum: (v: string) => void;
  onScan: () => void;
}) {
  const [addr, setAddr] = useState('');
  const valid = /^\d{12}$/.test(num) && addr.trim().length > 0;
  return (
    <Sheet visible={visible} onClose={onClose} title="CCCD eKYC Verification" subtitle="Ministry of Public Security chip-based ID">
      <Button label="Scan CCCD with camera" icon="document_scanner" variant="tonal" block onPress={onScan} />
      <Field label="12-digit CCCD number" value={num} onChange={(v) => setNum(v.replace(/\D/g, '').slice(0, 12))} keyboard="number-pad" />
      <Field label="Permanent address" value={addr} onChange={setAddr} />
      <Row>
        {num.length === 12 ? <Badge label="Number read" icon="check_circle" /> : <Badge label="Scan or type" icon="photo_camera" tone="neutral" />}
        <Badge label="NFC chip ready" icon="nfc" tone="secondary" />
      </Row>
      <Button label="Verify with VNeID & NFC" disabled={!valid} onPress={onClose} block />
    </Sheet>
  );
}

function KeyValue({ k, v }: { k: string; v: string }) {
  return (
    <View>
      <T variant="labelSm" color={colors.onSurfaceVariant}>
        {k}
      </T>
      <T variant="labelMd">{v}</T>
    </View>
  );
}
