import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Button, Card, HelpButton, IconTile, Row, SectionHeader, Screen, TopBar, useInfoSheet } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

const quiz = [
  { q: '“Ăn quả nhớ kẻ ______”', options: ['trồng cây', 'hái hoa', 'tưới nước'], answer: 'trồng cây' },
  { q: '“Uống nước nhớ ______”', options: ['nguồn', 'sông', 'mưa'], answer: 'nguồn' },
  { q: '“Có công mài sắt, có ngày nên ______”', options: ['kim', 'dao', 'búa'], answer: 'kim' },
];

const more = [
  { icon: 'grid_view', title: 'Memory Card Match', sub: '5 min • Calm visual recall', cta: 'Start' },
  { icon: 'calculate', title: 'Everyday Number Puzzle', sub: '5 min • Gentle counting', cta: 'Start' },
  { icon: 'self_improvement', title: 'Seated Stretching', sub: '10 min • Vietnamese guide', cta: 'Watch' },
];

/** "Brain Games & Exercise". */
export default function BrainGames() {
  const [info, sheet] = useInfoSheet(true);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const item = quiz[i];
  const right = picked === item.answer;

  return (
    <Screen
      large
      header={
        <TopBar
          large
          back="/elderly"
          title="Brain Games"
          subtitle="Gentle memory & movement"
          actions={<HelpButton large onPress={() => info('Activity', 'Pick the word that finishes the proverb. There is no timer, take your time.')} />}
        />
      }>
      <Card tone="success">
        <Row>
          <Icon name="star" size={40} color={colors.warning} />
          <View style={{ flex: 1 }}>
            <T variant="titleLg">3 days in a row!</T>
            <T variant="bodyLg">10 minutes a day keeps your mind bright.</T>
          </View>
        </Row>
      </Card>

      <Card highlight>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={space.sm}>
            <Icon name="psychology" color={colors.primary} />
            <T variant="labelLg" color={colors.primary}>
              Proverb match
            </T>
          </Row>
          <T variant="labelLg" color={colors.onSurfaceVariant}>
            {i + 1} of {quiz.length}
          </T>
        </Row>
        <T variant="headlineMd" center>
          {item.q}
        </T>
        {item.options.map((o) => {
          const chosen = picked === o;
          const bg = chosen ? (right ? colors.successContainer : colors.errorContainer) : colors.surfaceLowest;
          return (
            <Pressable
              key={o}
              accessibilityRole="button"
              disabled={right}
              onPress={() => setPicked(o)}
              style={[styles.option, { backgroundColor: bg }, chosen && { borderColor: right ? colors.primary : colors.error }]}>
              <T variant="titleLg" style={{ flex: 1 }}>
                {o}
              </T>
              <Icon name={chosen ? (right ? 'check_circle' : 'close') : 'chevron_right'} size={28} color={chosen && !right ? colors.error : colors.primary} />
            </Pressable>
          );
        })}
        {picked ? (
          <T variant="bodyLg" color={right ? colors.primary : colors.error} center>
            {right ? 'Đúng rồi! Well done.' : 'Not quite, try another one.'}
          </T>
        ) : null}
        {right ? (
          <Button
            large
            block
            label={i + 1 < quiz.length ? 'Next proverb' : 'Play again'}
            iconRight="arrow_forward"
            onPress={() => {
              setI((n) => (n + 1) % quiz.length);
              setPicked(null);
            }}
          />
        ) : null}
      </Card>

      <SectionHeader large title="More activities" />
      {more.map((m) => (
        <Card key={m.title}>
          <Row>
            <IconTile name={m.icon} />
            <View style={{ flex: 1 }}>
              <T variant="titleMd">{m.title}</T>
              <T color={colors.onSurfaceVariant}>{m.sub}</T>
            </View>
          </Row>
          <Button large block variant="tonal" label={m.cta} onPress={() => info(m.title, `${m.sub}. Starting in a moment. Tap Done to come back.`)} />
        </Card>
      ))}
      {sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.outlineVariant,
  },
});
