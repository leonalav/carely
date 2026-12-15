import { useState } from 'react';
import { View } from 'react-native';

import { CaregiverHeader } from '@/components/caregiver-header';
import { T } from '@/components/text';
import { Badge, Button, Card, ListItem, ProgressBar, Row, SectionHeader, Screen, Sheet, useInfoSheet } from '@/components/ui';
import { colors, space } from '@/theme/tokens';

const quiz = [
  { q: 'Mrs. Lan becomes agitated in the late afternoon. What should you do first?', options: ['Calmly reduce noise and light', 'Explain she is confused', 'Call the family right away'], answer: 0 },
  { q: 'She insists on going “home” while at home. Best response?', options: ['Correct her firmly', 'Validate the feeling and redirect', 'Lock the door'], answer: 1 },
];

/** "Caregiver Growth & Certifications". */
export default function Growth() {
  const [info, sheet] = useInfoSheet();
  const [module, setModule] = useState(false);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [passed, setPassed] = useState(false);
  const progress = passed ? 1 : 0.8;

  const close = () => {
    setModule(false);
    setStep(0);
    setPicked(null);
  };

  return (
    <Screen
      header={
        <CaregiverHeader
          title="Growth & Skills"
          subtitle={passed ? 'Level 3 unlocked!' : '80% to Level 3 Senior Care'}
          onHelp={() => info('Growth & Skills', 'Finish courses and keep credentials valid to unlock higher tiers and better pay.')}
        />
      }>
      <Card tone="primary">
        <T variant="labelSm" color={colors.onPrimary}>
          {passed ? 'Tier unlocked' : 'Next tier unlock'}
        </T>
        <T variant="headlineMd" color={colors.onPrimary}>
          Level 3 Senior Specialist
        </T>
        <Badge label="+15k/h rate" icon="trending_up" />
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="labelSm" color={colors.onPrimary}>
            Progress • {passed ? '5' : '4'} of 5 milestones
          </T>
          <T variant="labelLg" color={colors.onPrimary}>
            {Math.round(progress * 100)}%
          </T>
        </Row>
        <ProgressBar value={progress} color={colors.inversePrimary} />
        <T variant="labelMd" color={colors.onPrimary}>
          {passed ? 'Your base rate is now +15,000₫/h on every shift.' : 'Complete Dementia Care Module 3 to unlock +15,000₫/h base rate.'}
        </T>
      </Card>

      <SectionHeader title="Training courses" />
      <Card highlight={!passed}>
        <Badge label={passed ? 'Passed' : 'In progress • 15m left'} icon={passed ? 'check_circle' : 'play_circle'} tone={passed ? 'success' : 'warning'} />
        <T variant="titleMd">Dementia Care & De-escalation</T>
        <T variant="labelSm" color={colors.onSurfaceVariant}>
          Required for Level 3 • Video + {quiz.length}-question quiz
        </T>
        {passed ? null : <Button label="Resume Module 3" icon="play_arrow" block onPress={() => setModule(true)} />}
      </Card>
      <Card padding={space.sm}>
        <ListItem title="Post-Stroke Mobility Assist" subtitle="Completed • Dec 2026" trailing={<Badge label="Passed" icon="check_circle" />} />
        <ListItem title="Senior CPR & Fall Response" subtitle="Completed • Nov 2026" trailing={<Badge label="Passed" icon="check_circle" />} />
      </Card>

      <SectionHeader title="Verified credentials" />
      <Card padding={space.sm}>
        <ListItem icon="badge" iconTone="success" title="CCCD Chip eKYC" subtitle="Valid • VNeID synced" trailing={<Badge label="Verified" icon="verified_user" />} />
        <ListItem
          icon="gavel"
          title="Police Clearance (Lý lịch tư pháp)"
          subtitle="Renew due in 8 months"
          trailing={<Badge label="Active" icon="check_circle" />}
          onPress={() => info('Police clearance', 'We will remind you 30 days before it expires. Upload the renewed certificate in eKYC & Docs.')}
        />
      </Card>

      <Sheet visible={module} onClose={close} title="Module 3 quiz" subtitle={`Question ${step + 1} of ${quiz.length}`}>
        <T variant="titleMd">{quiz[step].q}</T>
        {quiz[step].options.map((o, i) => {
          const chosen = picked === i;
          const ok = i === quiz[step].answer;
          return (
            <Button
              key={o}
              label={o}
              block
              variant={chosen ? (ok ? 'primary' : 'danger') : 'outline'}
              icon={chosen ? (ok ? 'check' : 'close') : undefined}
              onPress={() => setPicked(i)}
            />
          );
        })}
        {picked === quiz[step].answer ? (
          <View style={{ gap: space.sm }}>
            <T color={colors.primary}>Correct.</T>
            <Button
              label={step + 1 < quiz.length ? 'Next question' : 'Finish module'}
              block
              onPress={() => {
                if (step + 1 < quiz.length) {
                  setStep(step + 1);
                  setPicked(null);
                } else {
                  setPassed(true);
                  close();
                }
              }}
            />
          </View>
        ) : picked !== null ? (
          <T color={colors.error}>Not quite. Try another answer.</T>
        ) : null}
      </Sheet>
      {sheet}
    </Screen>
  );
}
