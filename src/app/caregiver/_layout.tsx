import { Stack } from 'expo-router';
import { useEffect } from 'react';

import { ensureParty } from '@/lib/store';
import { colors } from '@/theme/tokens';

/** Caregiver app: 4 tabs plus the active shift and history screens. */
export default function CaregiverLayout() {
  useEffect(() => ensureParty('caregiver'), []);
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }} />;
}
