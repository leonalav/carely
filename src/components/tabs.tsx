import { Tabs } from 'expo-router';

import { Icon } from '@/components/icon';
import { colors, fonts } from '@/theme/tokens';

export type TabDef = { name: string; title: string; icon: string };

/**
 * Bottom tab bar matching the Stitch nav: white bar, top border, green active item.
 * `large` gives the Elderly app its taller, high-contrast bar.
 */
export function RoleTabs({ tabs, large }: { tabs: TabDef[]; large?: boolean }) {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: large ? colors.onSecondaryContainer : colors.primary,
        tabBarInactiveTintColor: colors.onSurfaceVariant,
        tabBarActiveBackgroundColor: large ? colors.secondaryContainer : undefined,
        tabBarStyle: {
          backgroundColor: colors.surfaceLowest,
          borderTopColor: colors.outlineVariant,
          minHeight: large ? 76 : 60,
        },
        tabBarItemStyle: large ? { borderRadius: 16, margin: 4 } : undefined,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: large ? 13 : 12 },
      }}>
      {tabs.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color }) => <Icon name={t.icon} size={large ? 26 : 22} color={String(color)} />,
          }}
        />
      ))}
    </Tabs>
  );
}
