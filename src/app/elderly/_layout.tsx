import { Stack } from 'expo-router';
import { useEffect } from 'react';

import { ensureParty } from '@/lib/store';
import { colors } from '@/theme/tokens';

/** Elderly app: 3 large tabs plus Brain Games on top. */
export default function ElderlyLayout() {
  useEffect(() => ensureParty('patient'), []);
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }} />;
}
