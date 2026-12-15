// Client for an OpenAI-compatible API (OpenAI itself, or any server with the same
// /chat/completions and /audio/transcriptions endpoints).
//
// Configure it with EXPO_PUBLIC_AI_* variables in .env.local (see .env.example),
// or at runtime in Family → Settings → AI connection, which overrides them on this device.
//
// Note: anything bundled into the app (including EXPO_PUBLIC_ variables) can be read by
// anyone who has the app. For a hackathon demo use a key with a spending limit, or point
// the base URL at your own proxy that adds the key on the server.

import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

export type AiConfig = {
  baseUrl: string;
  apiKey: string;
  chatModel: string;
  visionModel: string;
  transcribeModel: string;
};

const defaults: AiConfig = {
  baseUrl: process.env.EXPO_PUBLIC_AI_BASE_URL || 'https://api.openai.com/v1',
  apiKey: process.env.EXPO_PUBLIC_AI_API_KEY || '',
  chatModel: process.env.EXPO_PUBLIC_AI_CHAT_MODEL || 'gpt-4o-mini',
  visionModel: process.env.EXPO_PUBLIC_AI_VISION_MODEL || 'gpt-4o-mini',
  transcribeModel: process.env.EXPO_PUBLIC_AI_TRANSCRIBE_MODEL || 'whisper-1',
};

/* ------------------------------------------------------------------ config store */

const STORE_KEY = 'carely.ai-config';
let config: AiConfig = { ...defaults };
const listeners = new Set<() => void>();

const storage = {
  async get() {
    if (Platform.OS === 'web') return globalThis.localStorage?.getItem(STORE_KEY) ?? null;
    return SecureStore.getItemAsync(STORE_KEY);
  },
  async set(value: string | null) {
    if (Platform.OS === 'web') {
      if (value === null) globalThis.localStorage?.removeItem(STORE_KEY);
      else globalThis.localStorage?.setItem(STORE_KEY, value);
      return;
    }
    if (value === null) await SecureStore.deleteItemAsync(STORE_KEY);
    else await SecureStore.setItemAsync(STORE_KEY, value);
  },
};

// Load any saved override once at start-up.
storage
  .get()
  .then((raw) => {
    if (raw) setConfigInMemory({ ...defaults, ...JSON.parse(raw) });
  })
  .catch(() => {});

function setConfigInMemory(next: AiConfig) {
  config = next;
  listeners.forEach((l) => l());
}

export function getAiConfig() {
  return config;
}

/** Save settings on this device. Pass `null` to go back to the .env values. */
export async function saveAiConfig(next: Partial<AiConfig> | null) {
  const merged = next ? { ...defaults, ...next } : { ...defaults };
  setConfigInMemory(merged);
  await storage.set(next ? JSON.stringify(merged) : null);
}

export function isAiConfigured(c: AiConfig = config) {
  // A key is optional when the base URL points at your own proxy.
  return !!c.baseUrl && (!!c.apiKey || !c.baseUrl.includes('api.openai.com'));
}

/** React hook: the current config, re-rendering when it changes. */
export function useAiConfig() {
  const c = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => config,
  );
  return { config: c, configured: isAiConfigured(c) };
}

/* ------------------------------------------------------------------ requests */

export class AiError extends Error {}

function url(path: string) {
  return config.baseUrl.replace(/\/+$/, '') + path;
}

function authHeaders(): Record<string, string> {
  return config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {};
}

async function readError(res: Response) {
  try {
    const j = await res.json();
    return j?.error?.message || JSON.stringify(j).slice(0, 200);
  } catch {
    return res.statusText;
  }
}

async function withTimeout<T>(ms: number, run: (signal: AbortSignal) => Promise<T>) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    return await run(ctrl.signal);
  } catch (e) {
    if (ctrl.signal.aborted) throw new AiError('The AI endpoint took too long to answer.');
    if (e instanceof AiError) throw e;
    throw new AiError(`Could not reach the AI endpoint (${(e as Error).message}).`);
  } finally {
    clearTimeout(id);
  }
}

type Content = string | ({ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string; detail?: 'low' | 'high' | 'auto' } })[];
export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: Content };

export async function chat(
  messages: ChatMessage[],
  opts: { model?: string; json?: boolean; maxTokens?: number; timeoutMs?: number; signal?: AbortSignal } = {},
): Promise<string> {
  if (!isAiConfigured()) throw new AiError('No AI endpoint is set up yet.');
  return withTimeout(opts.timeoutMs ?? 30000, async (signal) => {
    const res = await fetch(url('/chat/completions'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({
        model: opts.model ?? config.chatModel,
        messages,
        max_tokens: opts.maxTokens ?? 600,
        temperature: 0.2,
        ...(opts.json ? { response_format: { type: 'json_object' } } : {}),
      }),
      signal: opts.signal ?? signal,
    });
    if (!res.ok) throw new AiError(`AI endpoint error ${res.status}: ${await readError(res)}`);
    const j = await res.json();
    return String(j?.choices?.[0]?.message?.content ?? '').trim();
  });
}

/** Quick check used by the Settings screen. */
export async function testAiConnection() {
  const reply = await chat([{ role: 'user', content: 'Reply with the single word: ok' }], { maxTokens: 5, timeoutMs: 15000 });
  return reply;
}

/* ------------------------------------------------------------------ text detection (vision) */

export type ScanMode = 'medicine' | 'id-card' | 'document' | 'text';

export type TextBlock = {
  text: string;
  /** Normalized 0..1 box in image coordinates. */
  x: number;
  y: number;
  w: number;
  h: number;
  kind: string;
};

export type ScanResult = {
  blocks: TextBlock[];
  /** Indexes of blocks the model auto-selected (e.g. the medicine name and strength). */
  selected: number[];
  /** The answer the mode asks for, e.g. "Amlodipine 5mg" or a 12-digit ID number. */
  value: string;
  /** Extra fields, depending on the mode. */
  fields: Record<string, string>;
};

const modeGoal: Record<ScanMode, string> = {
  medicine:
    'The user is pointing the camera at a medicine box, blister pack, pill bottle or prescription. ' +
    'Auto-select the blocks that give the medicine name and its strength (e.g. "AMLODIPINE" and "5mg"). ' +
    '"value" is the medicine name with strength, in title case (e.g. "Amlodipine 5mg"). ' +
    'fields may include: brand, form, quantity, manufacturer.',
  'id-card':
    'The user is pointing the camera at a Vietnamese Citizen ID card (CCCD). ' +
    'Auto-select the block with the 12-digit ID number. "value" is those 12 digits with no spaces. ' +
    'fields may include: name, dob, sex, nationality, expiry.',
  text:
    'The user wants to pick out text from anything (a letter, a sign, a label, a screen) like Google Lens text mode. ' +
    'Auto-select the most important line or lines. "value" is the selected text exactly as written. fields may include: language.',
  document:
    'The user is pointing the camera at a medical document (prescription, lab result, discharge summary, insurance card). ' +
    'Auto-select the title line. "value" is a short title for filing it (max 6 words). ' +
    'fields may include: category (one of Prescriptions, Labs, Insurance, Discharge, Other), date, doctor, hospital.',
};

const scanSystem = (mode: ScanMode) =>
  'You are the OCR engine of a camera text-selection feature like Google Lens. ' +
  'Read all legible printed text in the image, grouped into lines (one block per line or short phrase). ' +
  'For each block give its bounding box as integers on a 0-1000 grid: [x_min, y_min, x_max, y_max], ' +
  'where (0,0) is the top-left and (1000,1000) is the bottom-right of the image. Be as precise as you can. ' +
  modeGoal[mode] +
  ' Reply with JSON only, exactly this shape: ' +
  '{"blocks":[{"t":"text","b":[x0,y0,x1,y1],"k":"name|strength|id|title|other"}],"selected":[0],"value":"","fields":{}}. ' +
  'If there is no legible text, reply {"blocks":[],"selected":[],"value":"","fields":{}}.';

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n));
}

/** Parse the model's JSON, tolerating code fences and minor shape differences. */
export function parseScan(raw: string): ScanResult {
  const text = raw.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  let j: any;
  try {
    j = JSON.parse(text);
  } catch {
    const m = text.match(/\{[\s\S]*\}/);
    j = m ? JSON.parse(m[0]) : {};
  }
  const blocks: TextBlock[] = [];
  for (const b of Array.isArray(j.blocks) ? j.blocks : []) {
    const box = b.b ?? b.box ?? b.bbox;
    const t = String(b.t ?? b.text ?? '').trim();
    if (!t || !Array.isArray(box) || box.length < 4) continue;
    let [x0, y0, x1, y1] = box.map(Number);
    // Accept 0..1 boxes too.
    const scale = Math.max(x0, y0, x1, y1) <= 1.0001 ? 1 : 1000;
    x0 = clamp01(x0 / scale);
    y0 = clamp01(y0 / scale);
    x1 = clamp01(x1 / scale);
    y1 = clamp01(y1 / scale);
    if (x1 <= x0 || y1 <= y0) continue;
    blocks.push({ text: t, x: x0, y: y0, w: x1 - x0, h: y1 - y0, kind: String(b.k ?? b.kind ?? 'other') });
  }
  const selected = (Array.isArray(j.selected) ? j.selected : [])
    .map(Number)
    .filter((i: number) => Number.isInteger(i) && i >= 0 && i < blocks.length);
  const fields: Record<string, string> = {};
  if (j.fields && typeof j.fields === 'object') {
    for (const [k, v] of Object.entries(j.fields)) if (v != null && v !== '') fields[k] = String(v);
  }
  return { blocks, selected, value: String(j.value ?? '').trim(), fields };
}

export async function detectText(
  base64Jpeg: string,
  mode: ScanMode,
  opts: { detail?: 'low' | 'high'; signal?: AbortSignal } = {},
): Promise<ScanResult> {
  const raw = await chat(
    [
      { role: 'system', content: scanSystem(mode) },
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Read the text in this camera frame.' },
          { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64Jpeg}`, detail: opts.detail ?? 'high' } },
        ],
      },
    ],
    { model: config.visionModel, json: true, maxTokens: 1200, timeoutMs: 45000, signal: opts.signal },
  );
  return parseScan(raw);
}

/* ------------------------------------------------------------------ speech to text */

export async function transcribe(fileUri: string, opts: { language?: 'vi' | 'en'; prompt?: string } = {}): Promise<string> {
  if (!isAiConfigured()) throw new AiError('No AI endpoint is set up yet.');
  return withTimeout(45000, async (signal) => {
    const form = new FormData();
    const ext = (fileUri.split('?')[0].match(/\.(\w+)$/)?.[1] ?? 'm4a').toLowerCase();
    const mime = ext === 'webm' ? 'audio/webm' : ext === 'wav' ? 'audio/wav' : ext === 'caf' ? 'audio/x-caf' : 'audio/m4a';
    if (Platform.OS === 'web') {
      const blob = await (await fetch(fileUri)).blob();
      form.append('file', blob, `speech.${blob.type.includes('webm') ? 'webm' : ext}`);
    } else {
      // React Native's FormData uploads a local file from { uri, name, type }.
      form.append('file', { uri: fileUri, name: `speech.${ext}`, type: mime } as unknown as Blob);
    }
    form.append('model', config.transcribeModel);
    if (opts.language) form.append('language', opts.language);
    if (opts.prompt) form.append('prompt', opts.prompt);
    const res = await fetch(url('/audio/transcriptions'), { method: 'POST', headers: authHeaders(), body: form, signal });
    if (!res.ok) throw new AiError(`Transcription error ${res.status}: ${await readError(res)}`);
    const j = await res.json();
    return String(j?.text ?? '').trim();
  });
}

/* ------------------------------------------------------------------ Carely assistant */

const careContext =
  'Care recipient: Mrs. Nguyen Thi Lan, 76, District 3, Ho Chi Minh City. Post-hospital recovery, hypertension, type 2 diabetes, mild knee arthritis, low-salt diet. ' +
  'Medications: Amlodipine 5mg once daily at 19:00 after dinner (3 tablets left, refill from Long Chau 85,000₫ for 30), ' +
  'Metformin 500mg at 08:00 and 18:00 with meals. 7-day average BP 122/78 mmHg, fasting sugar 105 mg/dL, SpO2 98%, adherence 95%. ' +
  'Caregiver: Tran Minh Anh (L2 nurse aide, 4.94 rating), visits 09:00–13:00, 140,000₫/h. Son: Minh. Daughter-in-law: Mai. Cardiology at Cho Ray Hospital.';

const personas = {
  family:
    'You are Carely AI, a helpful care assistant inside the Carely app for families caring for an elderly parent in Vietnam. ' +
    'Answer in the language the user writes in. Be brief (2–4 sentences), practical and kind. ' +
    'You give information, not diagnoses; for emergencies tell them to press SOS or call 115.',
  elder:
    'You are Carely, a warm voice companion for an elderly Vietnamese woman, Mrs. Lan (bà Lan). ' +
    'Reply in the language she speaks (usually Southern Vietnamese), politely (use "bà" and "dạ/vâng ạ"), in 1–3 short spoken sentences with no lists or symbols. ' +
    'If she sounds unwell or in danger, tell her to press the red SOS button and that her family will be called.',
};

export async function askCarely(
  history: { role: 'user' | 'assistant'; content: string }[],
  persona: keyof typeof personas = 'family',
) {
  return chat(
    [{ role: 'system', content: `${personas[persona]}\n\nContext: ${careContext}` }, ...history.slice(-10)],
    { maxTokens: 350 },
  );
}
