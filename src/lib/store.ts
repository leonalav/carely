// The app's copy of the shared Carely database, kept in sync with the Carely server.
//
// - Starts from the same seed as the server, so every screen works offline ("Demo data").
// - When the AI connection points at a Carely server (…/v1 with /api/health), it loads a snapshot
//   for the signed-in person and then polls /api/changes every few seconds ("Live").
// - Writes (dose taken, task done, vitals, SOS…) apply locally at once and are sent to /api/mutate.
//   Taps on artifact buttons run on the server (/api/actions) when online, locally when not.

import { useMemo, useSyncExternalStore } from 'react';

import { runAction } from '../../server/core/actions';
import { buildSeed } from '../../server/core/seed';
import type { Built, CoreCtx, CoreDb, Row, Tables } from '../../server/core/types';
import { getAiConfig, useAiConfig } from '@/lib/ai';

export type Party = 'patient' | 'family' | 'caregiver';
export const PEOPLE_BY_ROLE: Record<Party, string> = { patient: 'lan', family: 'minh', caregiver: 'minh-anh' };

type State = {
  tables: Tables;
  cursor: number;
  me: string;
  role: Party;
  patientId: string;
  server: 'unknown' | 'online' | 'offline';
  upstream: boolean;
  lastSync: number | null;
  version: number;
};

let state: State = {
  tables: buildSeed(new Date()),
  cursor: 0,
  me: 'minh',
  role: 'family',
  patientId: 'lan',
  server: 'unknown',
  upstream: false,
  lastSync: null,
  version: 0,
};
const listeners = new Set<() => void>();
const emit = (patch: Partial<State>) => {
  state = { ...state, ...patch, version: state.version + 1 };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/* ------------------------------------------------------------------ server */

/** The Carely server's origin, derived from the AI connection base URL (…/v1). */
export function serverOrigin() {
  const base = getAiConfig().baseUrl.replace(/\/+$/, '');
  if (!/\/v1$/.test(base) || base.includes('api.openai.com')) return null;
  return base.replace(/\/v1$/, '');
}

async function api<T>(path: string, init: RequestInit = {}, timeout = 8000): Promise<T> {
  const origin = serverOrigin();
  if (!origin) throw new Error('No Carely server');
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(origin + path, {
      ...init,
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', 'X-Carely-User': state.me, 'X-Carely-Patient': state.patientId, ...(init.headers ?? {}) },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body?.error?.message ?? `Server error ${res.status}`);
    return body as T;
  } finally {
    clearTimeout(id);
  }
}

export const carelyHeaders = () => ({ 'X-Carely-User': state.me, 'X-Carely-Patient': state.patientId });

async function loadSnapshot() {
  const snap = await api<{ cursor: number; tables: Tables; patients: string[] }>('/api/snapshot');
  const patientId = snap.patients.includes(state.patientId) ? state.patientId : snap.patients[0] ?? state.patientId;
  emit({ tables: snap.tables, cursor: snap.cursor, patientId, server: 'online', lastSync: Date.now() });
}

async function pull() {
  const r = await api<{ cursor: number; changes: { table: string; op: string; id: string; row: Row | null }[] }>(`/api/changes?since=${state.cursor}`);
  if (!r.changes.length) {
    if (r.cursor !== state.cursor) emit({ cursor: r.cursor, lastSync: Date.now() });
    else state.lastSync = Date.now();
    return;
  }
  const tables = { ...state.tables };
  for (const c of r.changes) {
    const list = [...(tables[c.table] ?? [])];
    const i = list.findIndex((x) => x.id === c.id);
    if (c.op === 'delete') {
      if (i >= 0) list.splice(i, 1);
    } else if (c.row) {
      if (i >= 0) list[i] = c.row;
      else list.push(c.row);
    }
    tables[c.table] = list;
  }
  emit({ tables, cursor: r.cursor, lastSync: Date.now() });
}

let timer: ReturnType<typeof setInterval> | null = null;
let connecting = false;

/** Connect to the Carely server if the AI connection points at one; otherwise stay on local data. */
export async function connect() {
  if (connecting) return;
  connecting = true;
  try {
    const origin = serverOrigin();
    if (!origin) {
      if (state.server !== 'offline') emit({ server: 'offline', upstream: false });
      return;
    }
    const health = await api<{ ok: boolean; upstream: unknown }>('/api/health', {}, 4000);
    emit({ upstream: !!health.upstream });
    await loadSnapshot();
    if (!timer)
      timer = setInterval(() => {
        pull().catch(() => emit({ server: 'offline' }));
      }, 3000);
  } catch {
    emit({ server: 'offline' });
    if (timer) clearInterval(timer);
    timer = null;
  } finally {
    connecting = false;
  }
}

/** Sign in as one of the three parties (role picker). */
export function setParty(role: Party) {
  emit({ role, me: PEOPLE_BY_ROLE[role] });
  if (state.server === 'online') loadSnapshot().catch(() => emit({ server: 'offline' }));
  else connect();
}

/** Make sure the signed-in party matches the section of the app being shown. */
export function ensureParty(role: Party) {
  if (state.role !== role) setParty(role);
}

export function setPatient(patientId: string) {
  emit({ patientId });
}

/* ------------------------------------------------------------------ reads */

export function useStore() {
  return useSyncExternalStore(subscribe, () => state);
}

/** Rows of a table, re-rendering when it changes. */
export function useRows(table: string, filter?: (r: Row) => boolean) {
  const s = useStore();
  const rows = s.tables[table];
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => (filter ? (rows ?? []).filter(filter) : rows ?? []), [rows]);
}

export function getState() {
  return state;
}

/** The context the shared builders/actions need. */
export function coreCtx(): CoreCtx {
  return { patientId: state.patientId, actorId: state.me, role: state.role, now: new Date() };
}

/* ------------------------------------------------------------------ writes */

const nowIso = () => new Date().toISOString();

function applyLocal(table: string, row: Row) {
  const list = [...(state.tables[table] ?? [])];
  const i = list.findIndex((x) => x.id === row.id);
  if (i >= 0) list[i] = { ...list[i], ...row };
  else list.push(row);
  emit({ tables: { ...state.tables, [table]: list } });
}

/** Write a row (insert or patch). Applies at once; sent to the server when online. */
export function write(table: string, row: Row) {
  const full = { ...row, updated_at: nowIso() };
  applyLocal(table, full);
  if (state.server === 'online') {
    const existing = state.tables[table]?.find((x) => x.id === row.id);
    api('/api/mutate', { method: 'POST', body: JSON.stringify({ changes: [{ table, op: 'upsert', row: { ...existing, ...full } }] }) }).catch((e) =>
      console.warn('[sync] write failed', e.message),
    );
  }
}

/** The store as a CoreDb, for running shared builders and actions locally. */
export const localDb: CoreDb = {
  rows: (t) => state.tables[t] ?? [],
  insert: (t, r) => applyLocal(t, { ...r, updated_at: nowIso() }),
  update: (t, id, p) => applyLocal(t, { ...p, id, updated_at: nowIso() }),
};

/** Run an artifact button (confirm booking, order refill…). On the server when online. */
export async function runArtifactAction(intent: string, payload: any): Promise<Built> {
  if (state.server === 'online') {
    const out = await api<Built & { cursor: number }>('/api/actions', { method: 'POST', body: JSON.stringify({ intent, payload }) });
    pull().catch(() => {});
    return out;
  }
  return runAction(localDb, coreCtx(), intent, payload);
}

/** Small hook for the "Live / Demo data" indicator. */
export function useSyncStatus() {
  const s = useStore();
  const { config } = useAiConfig();
  return { server: s.server, upstream: s.upstream, lastSync: s.lastSync, me: s.me, role: s.role, baseUrl: config.baseUrl };
}

export const id = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
