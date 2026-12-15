import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { BUILDERS, tableArtifact } from '../../../../server/core/artifacts';
import type { Artifact, ArtifactAction } from '../../../../server/core/types';
import { SyncLabel } from '@/components/ai-conversation';
import { ArtifactView } from '@/components/artifacts';
import { T } from '@/components/text';
import { Chip, ChipGroup, Screen, TopBar, useInfoSheet } from '@/components/ui';
import { coreCtx, localDb, runArtifactAction, useStore } from '@/lib/store';
import { colors, space } from '@/theme/tokens';

const groups: { key: string; label: string; types: { type: string; params?: any; note: string }[] }[] = [
  {
    key: 'health',
    label: 'Health',
    types: [
      { type: 'vitals_chart', params: { metric: 'bp', days: 14 }, note: '“How was her blood pressure?” Line chart with target bands; dots turn amber/red out of range.' },
      { type: 'vitals_chart', params: { metric: 'sugar', days: 30 }, note: 'Same chart for sugar, SpO₂, pulse or weight, over 7–90 days.' },
      { type: 'vitals_snapshot', note: '“How is she today?” Latest reading of each vital, who took it and when.' },
      { type: 'stats', note: 'Weekly overview, the default answer to open questions.' },
      { type: 'alert', note: 'SOS, falls and out-of-range vitals. Acknowledge so everyone knows it’s handled.' },
    ],
  },
  {
    key: 'meds',
    label: 'Medicines',
    types: [
      { type: 'medication_schedule', note: 'Today’s doses as a timeline: taken (by whom), due, late, missed.' },
      { type: 'adherence', params: { days: 14 }, note: 'Adherence %, per medicine, with missed days.' },
      { type: 'refill_order', note: 'Stock, days left and price; ordering needs a tap.' },
      { type: 'medication_info', params: { name: 'Amlodipine' }, note: 'Answer to a medicine scan: matched to her prescription or not, timing, cautions.' },
    ],
  },
  {
    key: 'care',
    label: 'Care & schedule',
    types: [
      { type: 'caregiver_options', params: { day: 1, time: '14:00', hours: 3 }, note: '“Who’s free tomorrow?” Ranked by availability, regular caregivers and rating.' },
      { type: 'booking', params: { caregiver_id: 'huong', day: 2, time: '14:00', hours: 3 }, note: 'Booking draft with price and family split; confirming pays from the wallet and reaches the caregiver.' },
      { type: 'calendar', note: 'Next 7 days of visits, appointments, bookings and medicine times. Tap a day.' },
      { type: 'live_visit', note: 'Caregiver on site now: check-in, task progress, next task.' },
      { type: 'visit_report', note: 'After a visit: times, tasks, vitals, mood, notes and rating.' },
      { type: 'appointment', note: 'Next doctor visit with escort and what to bring.' },
      { type: 'care_plan', note: 'Conditions, targets, diet and daily routine.' },
    ],
  },
  {
    key: 'money',
    label: 'Money & records',
    types: [
      { type: 'spending', note: 'Spending by category, who paid their share, wallet balance. Family only.' },
      { type: 'documents', note: 'Files in the vault, e.g. “find the prescription”.' },
    ],
  },
];

/** Design catalog of every card Carely AI can put in a chat, built from the current care data. */
export default function ArtifactGallery() {
  const store = useStore();
  const [group, setGroup] = useState('all');
  const [info, sheet] = useInfoSheet();

  const built = useMemo(() => {
    void store.version;
    const ctx = coreCtx();
    return groups.map((g) => ({
      ...g,
      items: g.types
        .map((t) => ({ ...t, artifact: BUILDERS[t.type](localDb, ctx, t.params ?? {}).artifact }))
        .filter((x): x is typeof x & { artifact: Artifact } => !!x.artifact),
    }));
  }, [store.version]);

  const extras: { note: string; artifact: Artifact }[] = [
    {
      note: 'Answer to a question no card covers: the agent runs a read-only SQL query on the care data and shows a table.',
      artifact: tableArtifact('Doses missed in the last 14 days', [
        { date: '2026-12-08', medicine: 'Metformin 500mg', time: '18:00' },
        { date: '2026-12-11', medicine: 'Amlodipine 5mg', time: '19:00' },
      ]),
    },
    {
      note: 'What every action returns once it has run, synced to the other apps.',
      artifact: { id: 'rcpt-demo', type: 'receipt', title: 'Booking confirmed', data: { status: 'success', ref: 'bk-demo', lines: [{ k: 'Caregiver', v: 'Pham Thu Huong' }, { k: 'When', v: 'Thu • 14:00–17:00' }, { k: 'Paid', v: '390,000₫ from Carely wallet' }] } },
    },
  ];

  const onAction = async (a: ArtifactAction) => {
    if (a.intent === 'call' || a.intent === 'open') return info(a.label, 'This opens the phone dialer or the related screen in the chat.');
    const out = await runArtifactAction(a.intent, a.payload);
    info(out.artifact?.title ?? a.label, out.summary);
  };

  return (
    <Screen header={<TopBar back="/family/ai" title="Carely AI cards" subtitle="Every artifact the agent can show" />}>
      <SyncLabel />
      <T color={colors.onSurfaceVariant}>
        These cards are built from the care circle’s data and appear in chat under Carely AI’s reply. Buttons here really run: bookings and orders show up in the
        other apps.
      </T>
      <ChipGroup>
        <Chip label="All" selected={group === 'all'} onPress={() => setGroup('all')} />
        {groups.map((g) => (
          <Chip key={g.key} label={g.label} selected={group === g.key} onPress={() => setGroup(g.key)} />
        ))}
        <Chip label="Results" selected={group === 'results'} onPress={() => setGroup('results')} />
      </ChipGroup>
      {built
        .filter((g) => group === 'all' || group === g.key)
        .map((g) => (
          <View key={g.key} style={{ gap: space.md }}>
            <T variant="titleLg">{g.label}</T>
            {g.items.map((x, i) => (
              <View key={`${x.type}-${i}`} style={{ gap: space.xs }}>
                <T variant="labelSm" color={colors.onSurfaceVariant}>
                  {x.type} • {x.note}
                </T>
                <ArtifactView artifact={x.artifact} onAction={onAction} />
              </View>
            ))}
          </View>
        ))}
      {group === 'all' || group === 'results' ? (
        <View style={{ gap: space.md }}>
          <T variant="titleLg">Results</T>
          {extras.map((x) => (
            <View key={x.artifact.id} style={{ gap: space.xs }}>
              <T variant="labelSm" color={colors.onSurfaceVariant}>
                {x.artifact.type} • {x.note}
              </T>
              <ArtifactView artifact={x.artifact} />
            </View>
          ))}
        </View>
      ) : null}
      {sheet}
    </Screen>
  );
}
