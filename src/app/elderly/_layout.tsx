import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

/** Elderly app: 3 large tabs plus Brain Games on top. */
export default function ElderlyLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }} />;
}
