import { useState } from 'react';
import { View } from 'react-native';

import { T } from '@/components/text';
import { Badge, Card, Chip, ChipGroup, HelpButton, Row, Screen, TopBar, useInfoSheet } from '@/components/ui';
import { colors, space } from '@/theme/tokens';

const shifts = [
  {
    id: 'lan',
    badge: '5.0 • +50k tip',
    icon: 'star',
    title: 'Mrs. Nguyen Thi Lan • 4h',
    when: 'Yesterday • 09:00 – 13:00 • District 3',
    pay: '+542,000₫',
    note: '“Minh Anh arrived early and logged vitals clearly.”',
    tip: true,
    week: true,
  },
  {
    id: 'hung',
    badge: '5.0 • Paid MoMo',
    icon: 'check_circle',
    title: 'Mr. Hung • 10h Overnight',
    when: 'Thu • 20:00 – 06:00 • District 1',
    pay: '+920,000₫',
    note: 'Calm overnight dementia monitoring, 2 hydration checks.',
    tip: false,
    week: true,
  },
  {
    id: 'cuc',
    badge: '4.9 • Paid VCB',
    icon: 'account_balance',
    title: 'Mrs. Cuc • 6h Respite',
    when: 'Tue • 09:00 – 15:00 • Binh Thanh',
    pay: '+686,400₫',
    note: 'Low-sugar lunch prep & afternoon garden walk.',
    tip: false,
    week: false,
  },
];

type Filter = 'all' | 'week' | 'tip';

/** "Shift History & Ratings". */
export default function ShiftHistory() {
  const [info, sheet] = useInfoSheet();
  const [filter, setFilter] = useState<Filter>('all');
  const list = shifts.filter((s) => filter === 'all' || (filter === 'week' ? s.week : s.tip));

  return (
    <Screen
      header={
        <TopBar
          back="/caregiver"
          title="Shift History"
          subtitle="142 shifts • 4.94 ★ avg"
          actions={
            <HelpButton
              compact
              onPress={() => info('Shift History Help', 'Ratings update after families review your visit summary. Tips are 100% yours with 0% platform fee.')}
            />
          }
        />
      }>
      <Row style={{ alignItems: 'stretch' }}>
        {[
          ['4.94 ★', '128 reviews'],
          ['99%', 'On-time'],
          ['34h', 'This week'],
        ].map(([v, k]) => (
          <Card key={k} tone="low" style={{ flex: 1, alignItems: 'center' }} padding={space.sm + 4}>
            <T variant="titleLg">{v}</T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {k}
            </T>
          </Card>
        ))}
      </Row>
      <ChipGroup>
        <Chip label={`All (${shifts.length})`} selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label="This week" selected={filter === 'week'} onPress={() => setFilter('week')} />
        <Chip label="With family tip" selected={filter === 'tip'} onPress={() => setFilter('tip')} />
      </ChipGroup>

      <T variant="titleMd">Completed shifts</T>
      {list.map((s) => (
        <Card key={s.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Badge label={s.badge} icon={s.icon} tone={s.tip ? 'warning' : 'success'} />
            <T variant="mono" color={colors.primary}>
              {s.pay}
            </T>
          </Row>
          <View style={{ gap: 2 }}>
            <T variant="titleMd">{s.title}</T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {s.when}
            </T>
          </View>
          <T color={colors.onSurfaceVariant}>{s.note}</T>
        </Card>
      ))}
      {sheet}
    </Screen>
  );
}
