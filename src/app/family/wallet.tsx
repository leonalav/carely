import { useState } from 'react';
import { View } from 'react-native';

import { T } from '@/components/text';
import {
  Badge,
  Button,
  Card,
  Field,
  HelpButton,
  IconTile,
  ListItem,
  ProgressBar,
  Row,
  Screen,
  SectionHeader,
  Sheet,
  TopBar,
  useInfoSheet,
} from '@/components/ui';
import { vnd } from '@/data/mock';
import { colors, space } from '@/theme/tokens';

/** "Wallet & Split-Pay". */
export default function Wallet() {
  const [info, sheet] = useInfoSheet();
  const [balance, setBalance] = useState(2_450_000);
  const [split, setSplit] = useState(60);
  const [topUp, setTopUp] = useState(false);
  const [editSplit, setEditSplit] = useState(false);
  const [draft, setDraft] = useState('60');

  return (
    <Screen
      header={
        <TopBar
          back="/family"
          title="Wallet & Split-Pay"
          subtitle="Family care fund • Mrs. Lan"
          actions={
            <HelpButton
              onPress={() =>
                info('Wallet & Split-Pay Help', 'Split-pay charges each sibling’s linked MoMo or Vietcombank account only after a shift is checked out or an order is confirmed.')
              }
            />
          }
        />
      }>
      <Card tone="primary" style={{ gap: space.md }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <T variant="labelSm" color={colors.onPrimary}>
              Family Care Wallet balance
            </T>
            <T variant="displayLg" color={colors.onPrimary} style={{ fontVariant: ['tabular-nums'] }}>
              {vnd(balance)}
            </T>
          </View>
          <Badge label="Auto-split on" icon="call_split" />
        </Row>
        <Row>
          <Button label="Top up" icon="add" variant="inverse" style={{ flex: 1 }} onPress={() => setTopUp(true)} />
          <Button label="Book care" icon="calendar_add_on" variant="tonal" style={{ flex: 1 }} href="/family/book" />
        </Row>
      </Card>

      <SectionHeader
        title="Sibling split-pay"
        action="Edit split"
        onAction={() => {
          setDraft(String(split));
          setEditSplit(true);
        }}
      />
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <T>Nguyen Hoang Minh (You)</T>
          <T variant="mono" color={colors.primary}>
            {split}%
          </T>
        </Row>
        <ProgressBar value={split / 100} />
        <Row style={{ justifyContent: 'space-between' }}>
          <T>Nguyen Thu Trang (Sister)</T>
          <T variant="mono" color={colors.onSurfaceVariant}>
            {100 - split}%
          </T>
        </Row>
      </Card>

      <SectionHeader title="Payment methods" />
      <ListItem
        leading={<IconTile name="account_balance_wallet" tone="error" />}
        title="MoMo Wallet"
        subtitle="•••• 812 • Auto-pay enabled"
        trailing={<Badge label="Primary" icon="check_circle" />}
      />
      <ListItem icon="account_balance" title="Vietcombank" subtitle="•••• 4019 • Napas / VietQR" trailing={<T variant="labelSm">Backup</T>} />
      <ListItem
        icon="workspace_premium"
        iconTone="plain"
        title="Carely Monthly Plan"
        subtitle="12h remaining this cycle"
        trailing={<T variant="labelSm">Active</T>}
      />

      <SectionHeader title="Recent invoices" />
      <ListItem
        title="4h Half-day • Minh Anh"
        subtitle={`Today • ${Math.round((560 * split) / 100)}k Minh / ${Math.round((560 * (100 - split)) / 100)}k Trang`}
        trailing={<Amount value="560,000₫" status="Pending" />}
      />
      <ListItem title="Long Chau Pharmacy" subtitle="Yesterday • Paid via MoMo" trailing={<Amount value="85,000₫" status="Paid" />} />

      <Sheet visible={topUp} onClose={() => setTopUp(false)} title="Confirm wallet top-up" subtitle="Add funds to Mrs. Lan’s care wallet">
        <Card tone="low">
          <T>Amount: 1,000,000₫</T>
          <T>Source: MoMo Wallet •••• 812</T>
          <T variant="labelSm" color={colors.onSurfaceVariant}>
            Unused balance is refundable anytime with 0₫ fee.
          </T>
        </Card>
        <Row>
          <Button label="Cancel" variant="neutral" style={{ flex: 1 }} onPress={() => setTopUp(false)} />
          <Button
            label="Confirm top-up"
            style={{ flex: 1 }}
            onPress={() => {
              setBalance((b) => b + 1_000_000);
              setTopUp(false);
            }}
          />
        </Row>
      </Sheet>

      <Sheet visible={editSplit} onClose={() => setEditSplit(false)} title="Edit sibling split-pay" subtitle="Automatically divides approved care invoices">
        <Field label="Minh share (%)" value={draft} onChange={(v) => setDraft(v.replace(/\D/g, '').slice(0, 3))} keyboard="number-pad" />
        <T color={colors.onSurfaceVariant}>Trang pays the remaining {Math.max(0, 100 - Number(draft || 0))}%.</T>
        <Button
          label="Save split"
          disabled={Number(draft) > 100 || draft === ''}
          onPress={() => {
            setSplit(Number(draft));
            setEditSplit(false);
          }}
          block
        />
      </Sheet>
      {sheet}
    </Screen>
  );
}

function Amount({ value, status }: { value: string; status: 'Paid' | 'Pending' }) {
  return (
    <View style={{ alignItems: 'flex-end' }}>
      <T variant="mono">{value}</T>
      <T variant="labelSm" color={status === 'Paid' ? colors.primary : colors.warning}>
        {status}
      </T>
    </View>
  );
}
