import { useState } from 'react';
import { View } from 'react-native';

import { T } from '@/components/text';
import { Badge, Button, Card, Field, ListItem, Row, Sheet } from '@/components/ui';
import { getAiConfig, saveAiConfig, testAiConnection, useAiConfig, type AiConfig } from '@/lib/ai';
import { colors, space } from '@/theme/tokens';

/** Settings row + sheet to point Carely at an OpenAI-compatible endpoint. */
export function AiConnection() {
  const { config, configured } = useAiConfig();
  const [open, setOpen] = useState(false);
  const host = config.baseUrl.replace(/^https?:\/\//, '').split('/')[0];
  return (
    <>
      <ListItem
        icon="hub"
        iconTone={configured ? 'success' : 'warning'}
        title="AI connection"
        subtitle={configured ? `${host} • ${config.visionModel}` : 'Not set up • camera text & voice use demo mode'}
        trailing={<Badge label={configured ? 'On' : 'Off'} tone={configured ? 'success' : 'warning'} />}
        onPress={() => setOpen(true)}
      />
      {open ? <AiSheet onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function AiSheet({ onClose }: { onClose: () => void }) {
  const [draft, setDraft] = useState<AiConfig>(getAiConfig());
  const [test, setTest] = useState<{ state: 'idle' | 'running' | 'ok' | 'fail'; msg?: string }>({ state: 'idle' });
  const set = (k: keyof AiConfig) => (v: string) => setDraft((d) => ({ ...d, [k]: v.trim() }));

  const save = async () => {
    await saveAiConfig(draft);
    return true;
  };

  return (
    <Sheet visible onClose={onClose} title="AI connection" subtitle="Any OpenAI-compatible API (chat, vision, transcription)">
      <Field label="Base URL" value={draft.baseUrl} onChange={set('baseUrl')} placeholder="https://api.openai.com/v1" keyboard="url" />
      <Field label="API key" value={draft.apiKey} onChange={set('apiKey')} placeholder="sk-…" secure optional />
      <Field label="Chat model" value={draft.chatModel} onChange={set('chatModel')} placeholder="gpt-4o-mini" keyboard="url" />
      <Field label="Vision model (camera text)" value={draft.visionModel} onChange={set('visionModel')} placeholder="gpt-4o-mini" keyboard="url" />
      <Field label="Transcription model (voice)" value={draft.transcribeModel} onChange={set('transcribeModel')} placeholder="whisper-1" keyboard="url" />
      <Card tone="low" padding={space.sm + 4}>
        <T variant="labelSm" color={colors.onSurfaceVariant}>
          Saved only on this phone (secure storage). The key travels from the phone to this URL, so for a shared demo use a key with a
          spending limit, or your own proxy URL with no key here.
        </T>
      </Card>
      {test.state !== 'idle' ? (
        <T variant="labelMd" color={test.state === 'fail' ? colors.error : colors.primary}>
          {test.state === 'running' ? 'Testing…' : test.state === 'ok' ? 'Connected ✓' : test.msg}
        </T>
      ) : null}
      <Row>
        <Button
          label="Test"
          icon="network_check"
          variant="neutral"
          style={{ flex: 1 }}
          disabled={test.state === 'running'}
          onPress={async () => {
            setTest({ state: 'running' });
            await save();
            try {
              await testAiConnection();
              setTest({ state: 'ok' });
            } catch (e) {
              setTest({ state: 'fail', msg: (e as Error).message });
            }
          }}
        />
        <Button
          label="Save"
          icon="check"
          style={{ flex: 1 }}
          onPress={async () => {
            await save();
            onClose();
          }}
        />
      </Row>
      <View style={{ alignItems: 'center' }}>
        <Button
          label="Reset to app defaults (.env)"
          variant="text"
          small
          onPress={async () => {
            await saveAiConfig(null);
            setDraft(getAiConfig());
            setTest({ state: 'idle' });
          }}
        />
      </View>
    </Sheet>
  );
}
