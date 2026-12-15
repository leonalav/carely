// Carely server: shared database + sync API + OpenAI-compatible endpoint for the Carely agent.
//
//   npm run server            (from the project root)
//
// Point the app at it in Family → Settings → AI connection: Base URL http://<this computer's IP>:8787/v1
// The app then uses:
//   POST /v1/chat/completions      model "carely-agent" → agent with database tools + artifacts
//                                  any other model      → passed through to the upstream API (vision OCR)
//   POST /v1/audio/transcriptions  → passed through to the upstream API (speech-to-text)
//   GET  /api/snapshot, /api/changes, POST /api/mutate, POST /api/actions → sync between the three apps
//
// Identity is a provisional header, X-Carely-User: lan | minh | minh-anh ... (no real auth yet).

import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';

import { hasUpstream, runAgent, upstream } from './agent.js';
import { buildArtifact, BUILDERS } from './core/artifacts.js';
import { runAction } from './core/actions.js';
import { openDb } from './db.js';

const PORT = Number(process.env.PORT) || 8787;
const db = openDb();

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Carely-User, X-Carely-Patient',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...cors });
  res.end(JSON.stringify(body));
}
const fail = (res, status, message) => send(res, status, { error: { message, type: 'carely_error' } });

async function readBody(req, limit = 30 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > limit) throw new Error('Request too large');
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

/** Who is calling and which patient they mean. */
function who(req, url, body = {}) {
  const actorId = String(req.headers['x-carely-user'] || url.searchParams.get('as') || body.as || 'minh');
  const person = db.person(actorId);
  if (!person) throw Object.assign(new Error(`Unknown user "${actorId}"`), { status: 401 });
  const patients = db.patientsOf(actorId);
  const asked = String(req.headers['x-carely-patient'] || url.searchParams.get('patient') || body.patient || '');
  const patientId = patients.includes(asked) ? asked : patients[0];
  return { actorId, role: person.role === 'patient' ? 'patient' : person.role, patientId, now: new Date() };
}

/** Forward a request unchanged to the upstream API (vision and transcription calls from the app). */
async function passThrough(req, res, path, body) {
  if (!hasUpstream()) return fail(res, 503, 'The Carely server has no upstream AI key. Set OPENAI_API_KEY in server/.env to read camera text and speech.');
  const r = await fetch(`${upstream.baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': req.headers['content-type'] || 'application/json', ...(upstream.apiKey ? { Authorization: `Bearer ${upstream.apiKey}` } : {}) },
    body,
  });
  res.writeHead(r.status, { 'Content-Type': r.headers.get('content-type') || 'application/json', ...cors });
  res.end(Buffer.from(await r.arrayBuffer()));
}

async function chatCompletions(req, res, url) {
  const raw = await readBody(req);
  const body = JSON.parse(raw.toString() || '{}');
  if (body.model !== 'carely-agent') return passThrough(req, res, '/chat/completions', raw);

  const ctx = who(req, url, body);
  const result = await runAgent(db, ctx, body.messages ?? []);
  const id = `chatcmpl-${Date.now().toString(36)}`;
  const created = Math.floor(Date.now() / 1000);
  const message = { role: 'assistant', content: result.text, artifacts: result.artifacts };
  const carely = { artifacts: result.artifacts, mode: result.mode, cursor: db.cursor(), patient: ctx.patientId, warning: result.warning };

  if (body.stream) {
    // Minimal streaming for clients that ask for it: one content chunk, then done.
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', ...cors });
    const chunk = (delta, finish = null) => res.write(`data: ${JSON.stringify({ id, object: 'chat.completion.chunk', created, model: 'carely-agent', choices: [{ index: 0, delta, finish_reason: finish }], carely })}\n\n`);
    chunk({ role: 'assistant', content: result.text, artifacts: result.artifacts });
    chunk({}, 'stop');
    res.end('data: [DONE]\n\n');
    return;
  }
  send(res, 200, { id, object: 'chat.completion', created, model: 'carely-agent', choices: [{ index: 0, message, finish_reason: 'stop' }], usage: result.usage ?? { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 }, carely });
}

const routes = {
  'GET /api/health': (req, res) =>
    send(res, 200, { ok: true, name: 'carely-server', upstream: hasUpstream() ? { baseUrl: upstream.baseUrl, model: upstream.model } : null, cursor: db.cursor() }),

  'GET /v1/models': (req, res) =>
    send(res, 200, { object: 'list', data: [{ id: 'carely-agent', object: 'model', owned_by: 'carely' }, ...(hasUpstream() ? [{ id: upstream.model, object: 'model', owned_by: 'upstream' }] : [])] }),

  'POST /v1/chat/completions': chatCompletions,

  'POST /v1/audio/transcriptions': async (req, res) => passThrough(req, res, '/audio/transcriptions', await readBody(req)),

  'GET /api/snapshot': (req, res, url) => {
    const ctx = who(req, url);
    send(res, 200, { ...db.snapshot(ctx.actorId), me: ctx.actorId, role: ctx.role, patients: db.patientsOf(ctx.actorId) });
  },

  'GET /api/changes': (req, res, url) => {
    const ctx = who(req, url);
    send(res, 200, db.changes(ctx.actorId, url.searchParams.get('since')));
  },

  'POST /api/mutate': async (req, res, url) => {
    const body = JSON.parse((await readBody(req)).toString() || '{}');
    const ctx = who(req, url, body);
    send(res, 200, db.mutate(ctx.actorId, body.changes ?? []));
  },

  'POST /api/actions': async (req, res, url) => {
    const body = JSON.parse((await readBody(req)).toString() || '{}');
    const ctx = who(req, url, body);
    const out = runAction(db.as(ctx.actorId), ctx, body.intent, body.payload);
    send(res, 200, { ...out, cursor: db.cursor() });
  },

  'GET /api/artifacts': (req, res, url) => {
    const ctx = who(req, url);
    const types = (url.searchParams.get('types') || Object.keys(BUILDERS).join(',')).split(',');
    const params = JSON.parse(url.searchParams.get('params') || '{}');
    send(res, 200, { artifacts: types.map((t) => buildArtifact(db.as(ctx.actorId), ctx, t, params[t]).artifact).filter(Boolean) });
  },

  'POST /api/reset': (req, res) => {
    db.reseed();
    send(res, 200, { ok: true, cursor: db.cursor() });
  },
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'OPTIONS') {
    res.writeHead(204, cors);
    return res.end();
  }
  const route = routes[`${req.method} ${url.pathname.replace(/\/+$/, '')}`];
  if (!route) return fail(res, 404, `No route ${req.method} ${url.pathname}`);
  try {
    await route(req, res, url);
  } catch (e) {
    console.warn(`[${req.method} ${url.pathname}]`, e.message);
    if (!res.headersSent) fail(res, e.status ?? 400, e.message);
  }
});

server.listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);
  console.log(`Carely server on port ${PORT}`);
  console.log(`  Upstream AI: ${hasUpstream() ? `${upstream.baseUrl} (${upstream.model})` : 'none — agent runs in offline mode (keyword router)'}`);
  console.log('  In the app, set Settings → AI connection → Base URL to:');
  for (const ip of ips.length ? ips : ['localhost']) console.log(`    http://${ip}:${PORT}/v1`);
});
