import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ComponentProps } from 'react';

import { Logo } from '@/components/logo';
import { colors } from '@/theme/tokens';

type MIName = ComponentProps<typeof MaterialIcons>['name'];
type MCIName = ComponentProps<typeof MaterialCommunityIcons>['name'];

// Material Symbols used by the Stitch designs that are missing from Material Icons.
const substitutes: Record<string, MIName> = {
  calendar_add_on: 'event',
  dock_to_right: 'menu-open',
  home_health: 'health-and-safety',
  monitoring: 'insights',
  person_check: 'how-to-reg',
  physical_therapy: 'accessibility-new',
  prescriptions: 'medication',
  shield_person: 'security',
  speech_to_text: 'record-voice-over',
};
const community: Record<string, MCIName> = {
  stethoscope: 'stethoscope',
};

/**
 * Renders an icon by its Material Symbols name as written in the Stitch HTML,
 * e.g. `<Icon name="family_restroom" />`. `name="carely"` shows the Carely logo.
 */
export function Icon({
  name,
  size = 22,
  color = colors.onSurface,
}: {
  name: string;
  size?: number;
  color?: string;
}) {
  // The Carely brand mark, so any icon slot (buttons, rails) can show the logo.
  if (name === 'carely') return <Logo size={size} />;
  if (community[name]) {
    return <MaterialCommunityIcons name={community[name]} size={size} color={color} />;
  }
  const mapped = substitutes[name] ?? (name.replace(/_/g, '-') as MIName);
  return <MaterialIcons name={mapped} size={size} color={color} />;
}
