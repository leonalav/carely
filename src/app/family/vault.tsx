import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { LensScanner } from '@/components/lens-scanner';
import { T } from '@/components/text';
import {
  Badge,
  Button,
  Card,
  Chip,
  ChipGroup,
  Divider,
  Field,
  HelpButton,
  IconButton,
  ListItem,
  Row,
  Screen,
  Segmented,
  Sheet,
  TopBar,
  useInfoSheet,
} from '@/components/ui';
import { SUPPORT_LINE } from '@/data/mock';
import { colors, space } from '@/theme/tokens';

type Cat = 'rx' | 'labs' | 'insurance' | 'id';
type Doc = { title: string; meta: string; cat: Cat; icon: string; detail: [string, string]; accent?: boolean };

const seedDocs: Doc[] = [
  {
    title: 'Cho Ray Cardiology Rx',
    meta: 'Dec 08, 2026 • PDF • 1.2 MB',
    cat: 'rx',
    icon: 'prescriptions',
    detail: ['Cho Ray Cardiology Prescription', 'Prescribed Dec 08, 2026 by Dr. Tran Tuan: Amlodipine 5mg (evening), Metformin 500mg (morning & evening).'],
  },
  {
    title: 'Blood Sugar & Lipid Panel',
    meta: 'Dec 02, 2026 • PDF • 840 KB',
    cat: 'labs',
    icon: 'biotech',
    detail: ['Blood Sugar & Lipid Panel', 'Fasting glucose 108 mg/dL, HbA1c 6.3%, LDL 98 mg/dL. All values within target range for Mrs. Lan.'],
  },
  {
    title: 'BHYT Insurance Card',
    meta: 'Valid Dec 2027 • DN479••••82',
    cat: 'insurance',
    icon: 'health_and_safety',
    accent: true,
    detail: ['BHYT Health Insurance Card', 'Card No. DN479••••••••82 • Registered at Cho Ray Hospital • Valid through Dec 31, 2027.'],
  },
  {
    title: 'Bao Viet Senior Gold',
    meta: 'Policy BV-2026-8841 • Active',
    cat: 'insurance',
    icon: 'policy',
    detail: ['Bao Viet Senior Gold Policy', 'Policy BV-2026-8841 • Covers inpatient, post-surgery rehab, and outpatient claims.'],
  },
  {
    title: 'Mrs. Lan CCCD (ID)',
    meta: 'Chip-verified • 0791 50•• ••19',
    cat: 'id',
    icon: 'badge',
    detail: ['Mrs. Lan Citizen ID (CCCD)', 'Chip-verified CCCD 0791 50•• ••19 • Used for clinic registration and insurance claims.'],
  },
];

const cats: { key: Cat | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'rx', label: 'Prescriptions' },
  { key: 'labs', label: 'Test results' },
  { key: 'insurance', label: 'BHYT & Insurance' },
  { key: 'id', label: 'IDs' },
];

/** "Document Vault & Care Plan". */
export default function Vault() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<'vault' | 'careplan'>(params.tab === 'careplan' ? 'careplan' : 'vault');
  const [filter, setFilter] = useState<Cat | 'all'>('all');
  const [docs, setDocs] = useState(seedDocs);
  const [uploading, setUploading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [draft, setDraft] = useState<{ title: string; cat: Cat }>({ title: '', cat: 'rx' });
  const [info, sheet] = useInfoSheet();

  const shown = docs.filter((d) => filter === 'all' || d.cat === filter);

  return (
    <Screen
      header={
        <TopBar
          back="/family"
          title="Vault & care plan"
          subtitle="Mrs. Lan (76) • Shared records"
          actions={
            <>
              <IconButton name="upload_file" label="Upload document" onPress={() => setUploading(true)} />
              <HelpButton
                compact
                onPress={() => info('24/7 Carely Support', `Need help uploading prescriptions, BHYT cards, or updating the care plan? Call ${SUPPORT_LINE} anytime.`)}
              />
            </>
          }
        />
      }
      footer={
        <Row>
          <Button label="Upload document" variant="tonal" style={{ flex: 1 }} onPress={() => setUploading(true)} />
          <Button
            label="Share with doctor"
            style={{ flex: 1 }}
            onPress={() => info('Share with Doctor or Caregiver', 'A time-limited encrypted link to Mrs. Lan’s care plan and latest prescriptions is ready to share.')}
          />
        </Row>
      }>
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { key: 'vault', label: 'Document vault' },
          { key: 'careplan', label: 'Care plan' },
        ]}
      />

      {tab === 'vault' ? (
        <>
          <Card tone="low" padding={space.sm}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Badge label="Encrypted • Shared with Dr. Tuan & Minh Anh" icon="lock" tone="neutral" />
              <Button
                label="Access"
                variant="text"
                small
                onPress={() => info('Vault Access Permissions', 'Dr. Tran Tuan (Cho Ray Clinic) and Caregiver Tran Minh Anh have read-only access to prescriptions and the care plan.')}
              />
            </Row>
          </Card>
          <ChipGroup>
            {cats.map((c) => (
              <Chip
                key={c.key}
                label={c.key === 'all' ? `All (${docs.length})` : c.label}
                selected={filter === c.key}
                onPress={() => setFilter(c.key)}
              />
            ))}
          </ChipGroup>
          {shown.map((d, i) => (
            <ListItem
              key={`${d.title}-${i}`}
              icon={d.icon}
              iconTone={d.accent ? 'success' : 'secondary'}
              title={d.title}
              subtitle={d.meta}
              trailing={<Button label="View" variant="neutral" small onPress={() => info(...d.detail)} />}
            />
          ))}
        </>
      ) : (
        <CarePlan onInfo={info} />
      )}

      <UploadSheet
        visible={uploading}
        onClose={() => setUploading(false)}
        draft={draft}
        setDraft={setDraft}
        onScan={() => {
          // iOS shows one modal at a time: close the sheet before opening the camera.
          setUploading(false);
          setTimeout(() => setScanning(true), 400);
        }}
        onSave={(title, cat) => {
          setDocs((d) => [
            { title, cat, meta: 'Just now • PDF • Encrypted', icon: 'description', detail: ['Encrypted Document', 'Document saved in Mrs. Lan’s AES-256 encrypted vault.'] },
            ...d,
          ]);
          setTab('vault');
          setFilter('all');
          setUploading(false);
          setDraft({ title: '', cat: 'rx' });
        }}
      />
      <LensScanner
        visible={scanning}
        mode="document"
        onClose={() => {
          setScanning(false);
          setTimeout(() => setUploading(true), 400);
        }}
        onDone={(r) => {
          const c = (r.fields.category ?? '').toLowerCase();
          const cat: Cat = c.startsWith('lab') ? 'labs' : c.startsWith('insur') ? 'insurance' : 'rx';
          setDraft({ title: r.value || r.text.slice(0, 40), cat });
          setScanning(false);
          setTimeout(() => setUploading(true), 400);
        }}
      />
      {sheet}
    </Screen>
  );
}

function CarePlan({ onInfo }: { onInfo: (t: string, b: string) => void }) {
  return (
    <>
      <Card highlight>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Badge label="Level 2 Care Plan" icon="verified" />
            <T variant="titleMd">Post-Hospital & Mobility Support</T>
          </View>
          <Button
            label="Re-assess"
            variant="text"
            onPress={() => onInfo('Care Needs Assessment', 'Update mobility, memory, or post-surgery recovery needs to automatically refresh the recommended care level.')}
          />
        </Row>
        <T color={colors.onSurfaceVariant}>Shared with Dr. Tran Tuan (Cho Ray) and preferred caregiver Tran Minh Anh.</T>
      </Card>

      <Card>
        <T variant="titleMd">Daily living & preferences</T>
        {[
          ['Mobility level', 'Walker-assisted indoors • Wheelchair for clinic visits'],
          ['Dietary needs & allergies', 'Low-salt, soft foods • No shellfish • No drug allergies'],
          ['Language & hobbies', 'Southern Vietnamese • Gardening & Cai Luong radio'],
        ].map(([k, v]) => (
          <Card key={k} tone="low" padding={space.sm}>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {k}
            </T>
            <T>{v}</T>
          </Card>
        ))}
      </Card>

      <Card>
        <T variant="titleMd">Scheduled medications</T>
        <Med name="Amlodipine 5mg" note="Blood pressure • 1 tablet after dinner" time="19:00" />
        <Divider />
        <Med name="Metformin 500mg" note="Blood sugar • Morning & evening" time="08:00 / 18:00" />
      </Card>
    </>
  );
}

function Med({ name, note, time }: { name: string; note: string; time: string }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <View style={{ flex: 1 }}>
        <T variant="labelMd">{name}</T>
        <T variant="labelSm" color={colors.onSurfaceVariant}>
          {note}
        </T>
      </View>
      <T variant="mono" color={colors.primary}>
        {time}
      </T>
    </Row>
  );
}

function UploadSheet({
  visible,
  onClose,
  onSave,
  onScan,
  draft,
  setDraft,
}: {
  visible: boolean;
  onClose: () => void;
  onSave: (title: string, cat: Cat) => void;
  onScan: () => void;
  draft: { title: string; cat: Cat };
  setDraft: (d: { title: string; cat: Cat }) => void;
}) {
  const { title, cat } = draft;
  const setTitle = (t: string) => setDraft({ ...draft, title: t });
  const setCat = (c: Cat) => setDraft({ ...draft, cat: c });
  return (
    <Sheet visible={visible} onClose={onClose} title="Upload to vault">
      <Button label="Scan with camera" icon="document_scanner" variant="tonal" block onPress={onScan} />
      <Field label="Document title" value={title} onChange={setTitle} placeholder="e.g. ECG Report Dec 2026" />
      <T variant="labelSm" color={colors.onSurfaceVariant}>
        Category
      </T>
      <ChipGroup>
        {cats
          .filter((c) => c.key !== 'all')
          .map((c) => (
            <Chip key={c.key} label={c.label} selected={cat === c.key} onPress={() => setCat(c.key as Cat)} />
          ))}
      </ChipGroup>
      <Button
        label="Save to encrypted vault"
        disabled={!title.trim()}
        onPress={() => {
          onSave(title.trim(), cat);
        }}
        block
      />
    </Sheet>
  );
}
