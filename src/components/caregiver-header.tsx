import { StyleSheet, View } from 'react-native';

import { T } from '@/components/text';
import { Avatar, Badge, HelpButton, IconButton } from '@/components/ui';
import { photos } from '@/data/mock';
import { colors, space } from '@/theme/tokens';

/** Header shared by the caregiver tabs: identity, verification tier, safety SOS and help. */
export function CaregiverHeader({
  title = 'Tran Minh Anh',
  subtitle = '4.94 • D1 & D3',
  onHelp,
  onSafety,
}: {
  title?: string;
  subtitle?: string;
  onHelp: () => void;
  onSafety?: () => void;
}) {
  return (
    <View style={styles.header}>
      <Avatar source={photos.minhAnh} size={44} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <T variant="titleMd" numberOfLines={1} style={{ flexShrink: 1 }}>
            {title}
          </T>
          <Badge label="L2" icon="verified" />
        </View>
        <T variant="labelSm" color={colors.onSurfaceVariant} numberOfLines={1}>
          {subtitle}
        </T>
      </View>
      {onSafety ? <IconButton name="shield_person" label="Safety SOS" tone="danger" onPress={onSafety} /> : null}
      <HelpButton compact onPress={onHelp} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm },
});
