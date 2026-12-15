import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Button, HelpButton, Row, Screen, useInfoSheet } from '@/components/ui';
import { SUPPORT_LINE } from '@/data/mock';
import { colors, radius, space, target, type } from '@/theme/tokens';

type Role = { key: string; label: string; icon: string; blurb: string; href: Href };

const roles: Role[] = [
  {
    key: 'elderly',
    label: 'Elderly',
    icon: 'elderly',
    blurb: 'Large text, voice assistant, daily pill reminders, and one-tap SOS.',
    href: '/elderly',
  },
  {
    key: 'family',
    label: 'Family member',
    icon: 'family_restroom',
    blurb: 'Book verified caregivers, track live visits, and manage care plans.',
    href: '/family',
  },
  {
    key: 'caregiver',
    label: 'Professional caregiver',
    icon: 'medical_services',
    blurb: 'Find nearby shifts, check in with GPS, and track your earnings.',
    href: '/caregiver',
  },
];

/** Onboarding: "Carely — Choose Your Role". */
export default function ChooseRole() {
  const [selected, setSelected] = useState('family');
  const [phone, setPhone] = useState('903 812 456');
  const [info, sheet] = useInfoSheet();
  const role = roles.find((r) => r.key === selected)!;

  return (
    <Screen
      header={
        <Row style={styles.brand}>
          <Row>
            <View style={styles.logo}>
              <Icon name="health_and_safety" color={colors.onPrimary} />
            </View>
            <View>
              <T variant="titleMd">Carely</T>
              <T variant="labelSm" color={colors.primary}>
                Vietnam Elder Care
              </T>
            </View>
          </Row>
          <HelpButton
            onPress={() =>
              info(
                'Choosing your Carely role',
                `Pick Elderly for simplified large-text care, Family member to book & monitor visits, or Professional caregiver to accept shifts. Need help? Call ${SUPPORT_LINE}.`,
              )
            }
          />
        </Row>
      }
      footer={
        <>
          <Button label={`Continue as ${role.label}`} iconRight="arrow_forward" onPress={() => router.replace(role.href)} block />
          <Button
            label="Already have an account? Sign in"
            variant="neutral"
            block
            onPress={() =>
              info(
                'Sign in with phone',
                'Enter your registered +84 phone number above and tap Continue to receive a 6-digit OTP and restore your existing Carely role.',
              )
            }
          />
        </>
      }>
      <View style={{ gap: space.xs }}>
        <T variant="headlineLg">You are a...</T>
        <T color={colors.onSurfaceVariant}>
          Select your role to set up your Carely account. You can switch modes anytime.
        </T>
      </View>

      <View accessibilityRole="radiogroup" style={{ gap: space.sm }}>
        {roles.map((r) => {
          const active = r.key === selected;
          return (
            <Pressable
              key={r.key}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              onPress={() => setSelected(r.key)}
              style={[styles.roleCard, active && styles.roleCardActive]}>
              <View style={[styles.roleIcon, active && { backgroundColor: colors.secondaryContainer }]}>
                <Icon name={r.icon} size={24} color={active ? colors.onSecondaryContainer : colors.primary} />
              </View>
              <View style={{ flex: 1, gap: space.xs }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T variant="titleMd">{r.label}</T>
                  <Icon
                    name={active ? 'radio_button_checked' : 'radio_button_unchecked'}
                    color={active ? colors.primary : colors.onSurfaceVariant}
                  />
                </Row>
                <T color={colors.onSurfaceVariant}>{r.blurb}</T>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.phoneBox}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="labelMd">Phone number</T>
          <T variant="labelSm" color={colors.primary}>
            Required
          </T>
        </Row>
        <Row gap={space.xs}>
          <View style={styles.prefix}>
            <T variant="mono">+84</T>
          </View>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="903 812 456"
            accessibilityLabel="Phone number"
            style={styles.phoneInput}
          />
        </Row>
        <T variant="labelSm" color={colors.onSurfaceVariant}>
          Protected under Decree 13/2023/NĐ-CP. We’ll send a 6-digit OTP.
        </T>
      </View>
      {sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: {
    justifyContent: 'space-between',
    paddingHorizontal: space.md,
    paddingTop: space.md,
    paddingBottom: space.sm,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
  },
  roleCardActive: { borderWidth: 2, borderColor: colors.primary },
  roleIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneBox: {
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLow,
  },
  prefix: {
    minHeight: target,
    justifyContent: 'center',
    paddingHorizontal: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainer,
  },
  phoneInput: {
    ...type.mono,
    flex: 1,
    minHeight: target,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
    color: colors.onSurface,
  },
});
