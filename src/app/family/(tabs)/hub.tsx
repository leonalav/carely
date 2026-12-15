import { View } from 'react-native';

import { T } from '@/components/text';
import {
  Avatar,
  Badge,
  Button,
  Card,
  HelpButton,
  IconTile,
  ListItem,
  Row,
  Screen,
  SectionHeader,
  TopBar,
  useInfoSheet,
} from '@/components/ui';
import { useElder } from '@/data/elder-context';
import { photos } from '@/data/mock';
import { colors } from '@/theme/tokens';

const members = [
  { name: 'Nguyen Hoang Minh (You)', role: 'Son • Primary Payer & Decision-Maker', photo: photos.minh, admin: true },
  { name: 'Nguyen Thu Trang', role: 'Daughter • Co-coordinator (40% split)', initials: 'NT' },
  { name: 'Tran Quoc Bao', role: 'Grandson • Viewer (Alerts & photos)', initials: 'TB' },
];

/** "Family Hub & Roles". */
export default function Hub() {
  const { elders, active, select } = useElder();
  const [info, sheet] = useInfoSheet();

  return (
    <Screen
      header={
        <TopBar
          title="Family Hub"
          subtitle={`3 members • ${elders.length} elder profiles`}
          leading={<IconTile name="family_restroom" tone="secondary" />}
          actions={
            <>
              <Button
                label="Invite"
                icon="person_add"
                variant="tonal"
                small
                onPress={() => info('Invite family', 'Share an invite link by Zalo or SMS. You choose their role before they join.')}
              />
              <HelpButton onPress={() => info('Family roles', 'Admins pay and decide, co-coordinators approve bookings, viewers see alerts and photos.')} />
            </>
          }
        />
      }>
      <SectionHeader title="Elder profiles" />
      {elders.map((e) => (
        <ListItem
          key={e.id}
          leading={e.photo ? <Avatar source={e.photo} /> : <IconTile name="elderly" />}
          title={e.name}
          subtitle={`${e.meta} • ${e.care}`}
          trailing={
            e.id === active.id ? (
              <Badge label="Active" icon="check_circle" />
            ) : (
              <Button label="Switch" variant="text" onPress={() => select(e.id)} />
            )
          }
        />
      ))}

      <SectionHeader title="Care circle & roles" action="Split-pay" href="/family/wallet" />
      {members.map((m) => (
        <ListItem
          key={m.name}
          leading={<Avatar source={m.photo} initials={m.initials} />}
          title={m.name}
          subtitle={m.role}
          trailing={
            m.admin ? (
              <Badge label="Admin" icon="verified_user" />
            ) : (
              <Button
                label="Edit role"
                variant="neutral"
                small
                onPress={() => info(`Edit role • ${m.name}`, 'Choose Decision-maker, Co-coordinator or Viewer, and which alerts they receive.')}
              />
            )
          }
        />
      ))}

      <SectionHeader title="Shared activity" />
      <Card>
        <Activity text="Trang approved Cho Ray clinic escort" when="08:40" />
        <Activity text="Minh topped up Family Wallet (+2M₫)" when="Yesterday" />
      </Card>

      <Row style={{ alignItems: 'stretch' }}>
        <Button label="Wallet & split-pay" icon="account_balance_wallet" variant="tonal" href="/family/wallet" style={{ flex: 1 }} />
        <Button label="Vault & care plan" icon="folder_shared" variant="tonal" href="/family/vault" style={{ flex: 1 }} />
      </Row>
      {sheet}
    </Screen>
  );
}

function Activity({ text, when }: { text: string; when: string }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <View style={{ flex: 1 }}>
        <T>{text}</T>
      </View>
      <T variant="labelSm" color={colors.onSurfaceVariant}>
        {when}
      </T>
    </Row>
  );
}
