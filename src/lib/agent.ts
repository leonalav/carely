// Talks to the Carely agent. With a Carely server: POST /v1/chat/completions (model "carely-agent"),
// which queries the shared database and returns artifacts. Without one: the same keyword router and
// artifact builders run on the app's local data, and a configured model (if any) only rewords the reply.

import { answerOffline } from '../../server/core/router';
import type { Artifact } from '../../server/core/types';
import { askCarely, isAiConfigured, type ChatMessage } from '@/lib/ai';
import { carelyHeaders, coreCtx, getState, localDb, serverOrigin } from '@/lib/store';

export type Attachment = {
  id: string;
  mode: 'medicine' | 'document' | 'text';
  /** Local photo URI (shown in the bubble). */
  uri?: string;
  /** Small JPEG for the model, base64. */
  base64?: string;
  /** Text the scanner selected. */
  text: string;
  value: string;
  fields?: Record<string, string>;
};

export type ChatTurn = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  attachments?: Attachment[];
  artifacts?: Artifact[];
  pending?: boolean;
  mode?: 'live' | 'offline' | 'demo';
};

/** How an attachment is described to the model (and to the offline router). */
export function attachmentNote(a: Attachment) {
  const label = a.mode === 'medicine' ? 'medicine' : a.mode === 'document' ? 'document' : 'text';
  const fields = a.fields && Object.keys(a.fields).length ? ` Fields: ${JSON.stringify(a.fields)}.` : '';
  return `[Attachment: ${label} scan] Photo from the camera.\nSelected text: "${a.value || a.text}"${fields}`;
}

/** OpenAI-format history. Only the latest message carries images, to keep requests small. */
function toMessages(turns: ChatTurn[]): ChatMessage[] {
  return turns
    .filter((t) => !t.pending)
    .map((t, i, all) => {
      if (t.role === 'assistant') {
        const facts = t.artifacts?.length ? `\n[Shown: ${t.artifacts.map((a) => a.title).join('; ')}]` : '';
        return { role: 'assistant', content: t.text + facts };
      }
      const notes = (t.attachments ?? []).map(attachmentNote).join('\n');
      const text = [notes, t.text].filter(Boolean).join('\n');
      const isLast = i === all.length - 1;
      const images = isLast ? (t.attachments ?? []).filter((a) => a.base64) : [];
      if (!images.length) return { role: 'user', content: text };
      return {
        role: 'user',
        content: [
          { type: 'text', text },
          ...images.map((a) => ({ type: 'image_url' as const, image_url: { url: `data:image/jpeg;base64,${a.base64}`, detail: 'high' as const } })),
        ],
      };
    });
}

export async function askAgent(turns: ChatTurn[]): Promise<{ text: string; artifacts: Artifact[]; mode: ChatTurn['mode'] }> {
  const origin = serverOrigin();
  if (origin && getState().server === 'online') {
    const res = await fetch(`${origin}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...carelyHeaders() },
      body: JSON.stringify({ model: 'carely-agent', messages: toMessages(turns) }),
    });
    const j = await res.json();
    if (!res.ok) throw new Error(j?.error?.message ?? `Carely server error ${res.status}`);
    const msg = j.choices?.[0]?.message ?? {};
    return { text: msg.content ?? '', artifacts: msg.artifacts ?? j.carely?.artifacts ?? [], mode: j.carely?.mode === 'model' ? 'live' : 'offline' };
  }

  // Local: real numbers from the app's data, picked by the keyword router.
  const last = toMessages(turns).at(-1);
  const lastText = typeof last?.content === 'string' ? last.content : (last?.content ?? []).map((c) => ('text' in c ? c.text : '')).join('\n');
  const local = answerOffline(localDb, coreCtx(), lastText);
  if (!isAiConfigured()) return { ...local, mode: 'demo' };
  try {
    // A plain OpenAI endpoint: let the model phrase the answer from the facts the cards show.
    const history = turns
      .filter((t) => !t.pending)
      .slice(-6)
      .map((t) => ({ role: t.role, content: t.role === 'user' ? [...(t.attachments ?? []).map(attachmentNote), t.text].join('\n') : t.text }));
    history.push({ role: 'user', content: `${history.pop()?.content}\n\n[Facts from the Carely database, shown to the user as cards: ${local.text}]` });
    const text = await askCarely(history as { role: 'user' | 'assistant'; content: string }[]);
    return { text, artifacts: local.artifacts, mode: 'offline' };
  } catch {
    return { ...local, mode: 'demo' };
  }
}

