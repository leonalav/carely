// Carely agent: an OpenAI-compatible chat model ("carely-agent") that can query the shared
// database and answer with artifacts (charts, bookings, calendars...) built from real rows.
//
// With an upstream model (OPENAI_API_KEY or UPSTREAM_API_KEY) it runs a tool-calling loop.
// Without one, or if the upstream fails, it falls back to the keyword router in core/router.js.

import { ARTIFACT_PARAMS, BUILDERS, buildArtifact, tableArtifact } from './core/artifacts.js';
import { answerOffline } from './core/router.js';
import { vnDate } from './core/seed.js';

export const upstream = {
  baseUrl: (process.env.UPSTREAM_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
  apiKey: process.env.UPSTREAM_API_KEY || process.env.OPENAI_API_KEY || '',
  model: process.env.AGENT_MODEL || 'gpt-4o-mini',
};
export const hasUpstream = () => !!upstream.apiKey || !upstream.baseUrl.includes('api.openai.com');

const tools = [
  {
    type: 'function',
    function: {
      name: 'show_artifact',
      description:
        'Render a card in the chat from live database rows and get its key numbers back. Use it for anything with numbers, dates, people or an action ' +
        '(charts, schedules, bookings, refills, spending). The card shows the details, so keep your text short. Types and params:\n' +
        Object.entries(ARTIFACT_PARAMS)
          .map(([k, v]) => `- ${k}: ${v}`)
          .join('\n'),
      parameters: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: Object.keys(BUILDERS) },
          params: { type: 'object', description: 'Parameters for that artifact type.' },
        },
        required: ['type'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'query_database',
      description:
        'Run one read-only SQLite SELECT over the care circle’s data (only rows this user may see) to answer questions no artifact covers. ' +
        'Times are ISO UTC strings; Vietnam is UTC+7. Set `title` to also show the result as a table card.',
      parameters: {
        type: 'object',
        properties: { sql: { type: 'string' }, title: { type: 'string' } },
        required: ['sql'],
      },
    },
  },
];

function systemPrompt(db, ctx) {
  const me = db.person(ctx.actorId);
  const pt = db.person(ctx.patientId);
  const vnNow = new Date(ctx.now.getTime() + 7 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
  return [
    `You are Carely AI, the care agent inside Carely, a Vietnamese elder-care app linking the patient, family and caregivers.`,
    `You are talking to ${me?.name} (${me?.role}). The patient in focus is ${pt?.name} (id "${ctx.patientId}").`,
    `Now in Vietnam: ${vnNow} (today is ${vnDate(ctx.now)}).`,
    `Rules:`,
    `- Get every number from the tools; never invent readings, prices, times or names.`,
    `- Prefer show_artifact. Show 1–3 artifacts per answer, the most relevant first. Use query_database only for questions no artifact answers.`,
    `- After the tools, reply in 1–3 short sentences in the user’s language, quoting the key numbers. Don’t repeat everything the card shows.`,
    `- You never book, pay or order yourself. Show a booking or refill_order artifact; the user confirms with its button.`,
    `- For a photo attachment of a medicine, read the name and show medication_info for it. For a document, summarise it and suggest saving it to the vault.`,
    `- You give information, not diagnoses. For emergencies say: press SOS or call 115.`,
    `Database tables:\n${db.schemaText()}`,
  ].join('\n');
}

/** Text of the latest user message, including scanned-text notes from attachments. */
function lastUserText(messages) {
  const m = [...messages].reverse().find((x) => x.role === 'user');
  if (!m) return '';
  if (typeof m.content === 'string') return m.content;
  return (m.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('\n');
}

async function callUpstream(body) {
  const res = await fetch(`${upstream.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(upstream.apiKey ? { Authorization: `Bearer ${upstream.apiKey}` } : {}) },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw new Error(`Upstream ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

/**
 * Answer a conversation. `messages` is the OpenAI-format history from the app
 * (user content may include image_url parts for camera attachments).
 * Returns { text, artifacts, mode: 'model' | 'offline', usage? }.
 */
export async function runAgent(db, ctx, messages) {
  const view = db.as(ctx.actorId);
  if (!hasUpstream()) return { ...answerOffline(view, ctx, lastUserText(messages)), mode: 'offline' };

  const artifacts = [];
  const convo = [{ role: 'system', content: systemPrompt(db, ctx) }, ...messages.filter((m) => m.role !== 'system').slice(-16)];
  try {
    for (let step = 0; step < 6; step++) {
      const res = await callUpstream({ model: upstream.model, messages: convo, tools, tool_choice: 'auto', temperature: 0.2, max_tokens: 700 });
      const msg = res.choices?.[0]?.message;
      if (!msg) throw new Error('Empty upstream reply');
      convo.push(msg);
      if (!msg.tool_calls?.length) {
        // A camera attachment always gets its card, even if the model answered without tools.
        const last = lastUserText(messages);
        if (!artifacts.length && last.includes('[Attachment:')) artifacts.push(...answerOffline(view, ctx, last).artifacts);
        return { text: String(msg.content ?? '').trim(), artifacts, mode: 'model', usage: res.usage };
      }
      for (const call of msg.tool_calls) {
        let result;
        try {
          const args = JSON.parse(call.function.arguments || '{}');
          if (call.function.name === 'show_artifact') {
            const { artifact, summary } = buildArtifact(view, ctx, args.type, args.params);
            if (artifact) artifacts.push(artifact);
            result = { shown: !!artifact, summary, data: artifact?.data };
          } else if (call.function.name === 'query_database') {
            const rows = db.scopedQuery(ctx.actorId, args.sql);
            if (args.title) artifacts.push(tableArtifact(args.title, rows));
            result = { rows, count: rows.length };
          } else result = { error: `Unknown tool ${call.function.name}` };
        } catch (e) {
          result = { error: e.message };
        }
        convo.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result).slice(0, 12000) });
      }
    }
    return { text: 'Here is what I found.', artifacts, mode: 'model' };
  } catch (e) {
    console.warn('[agent] upstream failed, using offline router:', e.message);
    const off = answerOffline(view, ctx, lastUserText(messages));
    return { ...off, mode: 'offline', warning: e.message };
  }
}
