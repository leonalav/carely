import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

/** Family app: the 5 tabs plus detail screens pushed on top of them. */
export default function FamilyLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }} />;
}
