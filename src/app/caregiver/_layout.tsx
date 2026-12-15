import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

/** Caregiver app: 4 tabs plus the active shift and history screens. */
export default function CaregiverLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }} />;
}
