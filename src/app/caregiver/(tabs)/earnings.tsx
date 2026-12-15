import { useState } from 'react';
import { View } from 'react-native';

import { BarChart } from '@/components/bar-chart';
import { CaregiverHeader } from '@/components/caregiver-header';
import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Badge, Button, Card, Divider, ListItem, ProgressBar, Row, SectionHeader, Screen, Segmented, Sheet, useInfoSheet } from '@/components/ui';
import { vnd } from '@/data/mock';
import { colors, space } from '@/theme/tokens';

type Range = 'week' | 'month' | '6m';

const trend: Record<Range, { values: number[]; labels: string[]; note: string; valueLabel: string }> = {
  week: {
    values: [540, 0, 686, 920, 610, 1100, 542],
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    note: 'Mon – Sun • Peak Sat 1.1M₫',
    valueLabel: '1.1M',
  },
  month: {
    values: [3.9, 4.4, 4.1, 4.85],
    labels: ['W1', 'W2', 'W3', 'W4'],
    note: 'Last 4 weeks • 17.3M₫ total',
    valueLabel: '4.85M',
  },
  '6m': {
    values: [12.1, 13.4, 14.8, 15.2, 16.9, 17.3],
    labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    note: '6 months • up 43%',
    valueLabel: '17.3M',
  },
};

const breakdown: [string, number][] = [
  ['Gross shift earnings (34h)', 5120000],
  ['Surge bonuses & family tips', 550000],
  ['Platform fee (12% on base)', -614400],
  ['PIT tax withheld (4.5%)', -205600],
];

/** "Caregiver Earnings". */
export default function Earnings() {
  const [info, sheet] = useInfoSheet();
  const [range, setRange] = useState<Range>('week');
  const [balance, setBalance] = useState(4850000);
  const [withdraw, setWithdraw] = useState<'closed' | 'pick' | 'confirm' | 'done'>('closed');
  const [method, setMethod] = useState('Vietcombank •••• 4821');
  const t = trend[range];

  return (
    <Screen header={<CaregiverHeader onHelp={() => info('Earnings', 'Tips and surge bonuses are 100% yours. Instant payouts are free to Vietcombank and MoMo.')} />}>
      <Card tone="primary">
        <T variant="labelSm" color={colors.onPrimary}>
          Available for instant payout
        </T>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="displayLg" color={colors.onPrimary}>
            {vnd(balance)}
          </T>
        </Row>
        <Badge label="+18% wk/wk" icon="trending_up" />
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="labelSm" color={colors.onPrimary}>
            Weekly goal • 88% reached
          </T>
          <T variant="labelSm" color={colors.onPrimary}>
            4.85M / 5.50M₫
          </T>
        </Row>
        <ProgressBar value={0.88} color={colors.inversePrimary} />
        <T variant="labelMd" color={colors.onPrimary}>
          1 more 4h shift unlocks your +150,000₫ Streak Bonus!
        </T>
        <Row>
          <Button label="Withdraw" icon="bolt" variant="inverse" style={{ flex: 1 }} disabled={balance === 0} onPress={() => setWithdraw('pick')} />
          <Button label="Auto-pay: Fri" icon="schedule" variant="tonal" style={{ flex: 1 }} onPress={() => info('Auto-pay', 'Your balance is paid to Vietcombank •••• 4821 every Friday at 18:00.')} />
        </Row>
      </Card>

      <Row style={{ alignItems: 'stretch' }}>
        <Card tone="low" style={{ flex: 1 }}>
          <Row gap={space.xs}>
            <T variant="labelSm" color={colors.onSurfaceVariant} style={{ flex: 1 }}>
              On-time streak
            </T>
            <Icon name="local_fire_department" size={20} color={colors.warning} />
          </Row>
          <T variant="titleLg">5 / 5 shifts</T>
          <T variant="labelSm" color={colors.primary}>
            +150k bonus ready
          </T>
        </Card>
        <Card tone="low" style={{ flex: 1 }}>
          <Row gap={space.xs}>
            <T variant="labelSm" color={colors.onSurfaceVariant} style={{ flex: 1 }}>
              Tips & surge
            </T>
            <Icon name="volunteer_activism" size={20} color={colors.primary} />
          </Row>
          <T variant="titleLg">+550,000₫</T>
          <T variant="labelSm" color={colors.primary}>
            100% yours • 0% fee
          </T>
        </Card>
      </Row>

      <Card>
        <T variant="titleMd">Income trend</T>
        <T variant="labelSm" color={colors.onSurfaceVariant}>
          {t.note}
        </T>
        <Segmented<Range>
          value={range}
          onChange={setRange}
          options={[
            { key: 'week', label: 'Week' },
            { key: 'month', label: 'Month' },
            { key: '6m', label: '6M' },
          ]}
        />
        <BarChart values={t.values} labels={t.labels} highlight={t.values.indexOf(Math.max(...t.values))} valueLabel={t.valueLabel} />
      </Card>

      <SectionHeader title="Transparent breakdown" action="Tax statement" onAction={() => info('Tax statement', 'Your 2026 PIT statement (4.5% withheld) is ready to download from Carely web.')} />
      <Card>
        {breakdown.map(([k, v]) => (
          <Row key={k} style={{ justifyContent: 'space-between' }}>
            <T color={colors.onSurfaceVariant} style={{ flex: 1 }}>
              {k}
            </T>
            <T variant="mono" color={v < 0 ? colors.error : colors.onSurface}>
              {v > 0 && k.startsWith('Surge') ? '+' : ''}
              {vnd(v)}
            </T>
          </Row>
        ))}
        <Divider />
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="titleMd">Net take-home</T>
          <T variant="mono" color={colors.primary}>
            4,850,000₫
          </T>
        </Row>
      </Card>

      <SectionHeader title="Recent shift payouts" action="History" href="/caregiver/history" />
      <Card padding={space.sm}>
        <ListItem icon="check_circle" iconTone="success" title="Mrs. Nguyen Thi Lan • 4h" subtitle="Today • Includes +50,000₫ family tip" trailing={<PayAmount amount="+542,000₫" status="Available" />} />
        <ListItem icon="payments" title="Mr. Hung • 10h Overnight" subtitle="Thu • +25% night surge" trailing={<PayAmount amount="+920,000₫" status="Paid • MoMo" />} />
        <ListItem icon="account_balance" title="Mrs. Cuc • 6h Respite" subtitle="Tue • Meal prep & walk" trailing={<PayAmount amount="+686,400₫" status="Paid • VCB" />} />
      </Card>

      <Sheet
        visible={withdraw !== 'closed'}
        onClose={() => setWithdraw('closed')}
        title={withdraw === 'done' ? 'Payout sent' : 'Instant withdraw'}
        subtitle={withdraw === 'done' ? undefined : `${vnd(balance)} available`}>
        {withdraw === 'pick' ? (
          <>
            {['Vietcombank •••• 4821', 'MoMo Wallet •••• 6812'].map((m) => (
              <ListItem
                key={m}
                icon={m.startsWith('MoMo') ? 'account_balance_wallet' : 'account_balance'}
                title={m}
                subtitle="0₫ fee • Instant"
                chevron
                onPress={() => {
                  setMethod(m);
                  setWithdraw('confirm');
                }}
              />
            ))}
          </>
        ) : null}
        {withdraw === 'confirm' ? (
          <>
            <T color={colors.onSurfaceVariant}>
              Send {vnd(balance)} to {method}? It usually arrives within 1 minute.
            </T>
            <Row>
              <Button label="Cancel" variant="neutral" style={{ flex: 1 }} onPress={() => setWithdraw('closed')} />
              <Button
                label="Confirm payout"
                style={{ flex: 1 }}
                onPress={() => {
                  setBalance(0);
                  setWithdraw('done');
                }}
              />
            </Row>
          </>
        ) : null}
        {withdraw === 'done' ? (
          <>
            <View style={{ alignItems: 'center', gap: space.sm }}>
              <Icon name="check_circle" size={48} color={colors.primary} />
              <T center>4,850,000₫ is on its way to {method}.</T>
            </View>
            <Button label="Done" block onPress={() => setWithdraw('closed')} />
          </>
        ) : null}
      </Sheet>
      {sheet}
    </Screen>
  );
}

function PayAmount({ amount, status }: { amount: string; status: string }) {
  return (
    <View style={{ alignItems: 'flex-end' }}>
      <T variant="mono">{amount}</T>
      <T variant="labelSm" color={colors.primary}>
        {status}
      </T>
    </View>
  );
}
