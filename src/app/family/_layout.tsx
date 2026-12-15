import { Stack } from 'expo-router';
import { useEffect } from 'react';

import { ensureParty } from '@/lib/store';
import { colors } from '@/theme/tokens';

/** Family app: the 5 tabs plus detail screens pushed on top of them. */
export default function FamilyLayout() {
  useEffect(() => ensureParty('family'), []);
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }} />;
}
