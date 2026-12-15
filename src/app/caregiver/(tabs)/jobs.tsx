import { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { CaregiverHeader } from '@/components/caregiver-header';
import { Icon } from '@/components/icon';
import { T } from '@/components/text';
import { Badge, Button, Card, Chip, ChipGroup, IconButton, Row, Screen, Segmented, useInfoSheet } from '@/components/ui';
import { jobs } from '@/data/jobs';
import { vnd } from '@/data/mock';
import { colors, fonts, radius, space } from '@/theme/tokens';

const filters = [
  { key: 'all', label: 'All (6)' },
  { key: 'urgent', label: 'Urgent +25%' },
  { key: 'near', label: 'Under 2 km' },
  { key: 'recurring', label: 'Recurring' },
  { key: 'overnight', label: 'Overnight' },
  { key: 'post', label: 'Post-hospital' },
];

type Sort = 'match' | 'pay' | 'near';

/** "Caregiver Jobs": search, filter, sort and accept shifts. */
export default function Jobs() {
  const [info, sheet] = useInfoSheet();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState<Sort>('match');
  const [saved, setSaved] = useState<string[]>(['lan']);
  const [accepted, setAccepted] = useState<string[]>([]);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    const out = jobs.filter(
      (j) =>
        (filter === 'all' || j.filters.includes(filter)) &&
        (!term || `${j.title} ${j.where} ${j.skills.join(' ')}`.toLowerCase().includes(term)),
    );
    if (sort === 'pay') return [...out].sort((a, b) => b.pay - a.pay);
    if (sort === 'near') return [...out].sort((a, b) => a.km - b.km);
    return out;
  }, [q, filter, sort]);

  const toggle = (arr: string[], id: string) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

  return (
    <Screen header={<CaregiverHeader onHelp={() => info('Finding shifts', 'Filter by urgency, distance or type. Accepted shifts appear on your Home screen.')} />}>
      <Row>
        <View style={styles.search}>
          <Icon name="search" color={colors.onSurfaceVariant} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search elder, district, skill"
            placeholderTextColor={colors.onSurfaceVariant}
            style={styles.input}
          />
        </View>
        <IconButton name="bookmark" label="Saved jobs" badge={saved.length ? String(saved.length) : undefined} onPress={() => info('Saved jobs', jobs.filter((j) => saved.includes(j.id)).map((j) => j.title).join('\n') || 'No saved jobs yet.')} />
      </Row>
      <ChipGroup>
        {filters.map((f) => (
          <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
        ))}
      </ChipGroup>

      <Card tone="success" padding={space.sm + 4}>
        <Row>
          <Icon name="bolt" color={colors.primary} />
          <View style={{ flex: 1 }}>
            <T variant="labelMd">Auto-dispatch active • L2 match</T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              Zones: D1, D3, Phu Nhuan
            </T>
          </View>
        </Row>
      </Card>
      <Segmented<Sort>
        value={sort}
        onChange={setSort}
        options={[
          { key: 'match', label: 'Best match' },
          { key: 'pay', label: 'Highest pay' },
          { key: 'near', label: 'Nearest' },
        ]}
      />

      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="titleMd">{list.length} shifts available</T>
        <T variant="labelSm" color={colors.onSurfaceVariant}>
          Updated just now
        </T>
      </Row>

      {list.map((j) => {
        const done = accepted.includes(j.id);
        return (
          <Card key={j.id} highlight={done}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Badge label={j.tag} icon={j.icon} tone={j.tagTone} />
              {j.match ? <Badge label={j.match} icon="verified" tone="success" /> : null}
            </Row>
            <T variant="titleMd">{j.title}</T>
            <T variant="labelSm" color={colors.onSurfaceVariant}>
              {j.where}
            </T>
            <Row style={{ justifyContent: 'space-between' }}>
              <T variant="mono">{vnd(j.pay)}</T>
              <T variant="labelSm" color={colors.primary}>
                {j.rate}
              </T>
            </Row>
            <ChipGroup>
              {j.skills.map((s) => (
                <Badge key={s} label={s} tone="neutral" />
              ))}
            </ChipGroup>
            <Row>
              <IconButton name={saved.includes(j.id) ? 'bookmark' : 'bookmark_border'} label="Save" tone={saved.includes(j.id) ? 'primary' : 'neutral'} onPress={() => setSaved((s) => toggle(s, j.id))} />
              <Button label="Details" variant="neutral" style={{ flex: 1 }} onPress={() => info('Shift details', `${j.title}\n${j.where}\nPay ${vnd(j.pay)} (${j.rate})\nSkills: ${j.skills.join(', ')}`)} />
              <Button label={done ? 'Accepted' : j.cta} icon={done ? 'check' : undefined} variant={done ? 'tonal' : 'primary'} style={{ flex: 1 }} onPress={() => setAccepted((a) => toggle(a, j.id))} />
            </Row>
          </Card>
        );
      })}
      {list.length === 0 ? (
        <View style={{ alignItems: 'center', gap: space.sm, padding: space.xl }}>
          <Icon name="search_off" size={40} color={colors.outline} />
          <T variant="titleMd">No matching shifts</T>
          <T color={colors.onSurfaceVariant} center>
            Try clearing your search or switching filter chips.
          </T>
        </View>
      ) : null}
      {sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 48,
    paddingHorizontal: space.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
  },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.onSurface, paddingVertical: space.sm },
});
