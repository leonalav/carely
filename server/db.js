// SQLite access, access rules for the three parties, and the change log used for sync.

import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

import { buildSeed, TABLES } from './core/seed.js';

const here = dirname(fileURLToPath(import.meta.url));
const schema = readFileSync(join(here, 'schema.sql'), 'utf8');

export function openDb(path = process.env.CARELY_DB || join(here, 'data', 'carely.db')) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const sql = new DatabaseSync(path);
  sql.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = OFF;');
  sql.exec(schema);
  const columns = Object.fromEntries(TABLES.map((t) => [t, sql.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name)]));
  const db = new CarelyDb(sql, columns);
  if (!sql.prepare('SELECT COUNT(*) AS n FROM people').get().n) db.reseed();
  return db;
}

/* ------------------------------------------------------------------ access rules */

// Which tables each party may read for patients in their care circle.
const HIDDEN = {
  patient: new Set(['payment_splits', 'wallet_topups']),
  caregiver: new Set(['payments', 'payment_splits', 'wallet_topups', 'documents']),
  family: new Set(),
};
// Which tables each party may write (always limited to their own patients).
const WRITABLE = {
  patient: new Set(['dose_logs', 'vitals', 'alerts', 'messages']),
  caregiver: new Set(['dose_logs', 'vitals', 'alerts', 'messages', 'visits', 'visit_tasks', 'notes', 'bookings']),
  family: new Set(TABLES.filter((t) => !['people', 'caregivers'].includes(t))),
};
// Directory tables everyone can read.
const PUBLIC = new Set(['people', 'caregivers']);

export class CarelyDb {
  constructor(sql, columns) {
    this.sql = sql;
    this.columns = columns;
    this.actor = null;
  }

  reseed(now = new Date()) {
    const data = buildSeed(now);
    this.sql.exec('BEGIN');
    try {
      for (const t of [...TABLES, 'change_log']) this.sql.exec(`DELETE FROM ${t}`);
      this.sql.exec("DELETE FROM sqlite_sequence WHERE name = 'change_log'");
      for (const t of TABLES) for (const row of data[t] ?? []) this.#write(t, row);
      this.sql.exec('COMMIT');
    } catch (e) {
      this.sql.exec('ROLLBACK');
      throw e;
    }
  }

  person(id) {
    return this.sql.prepare('SELECT * FROM people WHERE id = ?').get(id);
  }

  /** Patients this person is linked to through the care circle. */
  patientsOf(personId) {
    return this.sql.prepare('SELECT patient_id FROM care_circle WHERE person_id = ?').all(personId).map((r) => r.patient_id);
  }

  roleOf(personId) {
    return this.person(personId)?.role ?? null;
  }

  cursor() {
    return this.sql.prepare('SELECT COALESCE(MAX(seq), 0) AS c FROM change_log').get().c;
  }

  /** All rows of a table (used by the shared artifact builders, scoped by `scopeTo`). */
  rows(table) {
    if (!this.columns[table]) return [];
    return this.sql.prepare(`SELECT * FROM ${table}`).all();
  }

  /** Rows of every table a person may see. */
  snapshot(personId) {
    const role = this.roleOf(personId);
    const patients = this.patientsOf(personId);
    const out = {};
    for (const t of TABLES) {
      if (HIDDEN[role]?.has(t)) continue;
      out[t] = PUBLIC.has(t) ? this.rows(t) : this.rows(t).filter((r) => patients.includes(r.patient_id ?? r.id));
    }
    return { cursor: this.cursor(), tables: out };
  }

  /** Changes after `since` that a person may see. */
  changes(personId, since) {
    const role = this.roleOf(personId);
    const patients = new Set(this.patientsOf(personId));
    const rows = this.sql.prepare('SELECT * FROM change_log WHERE seq > ? ORDER BY seq LIMIT 500').all(Number(since) || 0);
    const changes = rows
      .filter((c) => !HIDDEN[role]?.has(c.tbl) && (PUBLIC.has(c.tbl) || patients.has(c.patient_id)))
      .map((c) => ({ seq: c.seq, table: c.tbl, op: c.op, id: c.row_id, row: c.data ? JSON.parse(c.data) : null, actor: c.actor_id, at: c.at }));
    return { cursor: rows.length ? rows[rows.length - 1].seq : Math.max(Number(since) || 0, 0), more: rows.length === 500, changes };
  }

  /** Apply a client's writes, checking that this person may make each one. */
  mutate(personId, changes) {
    const role = this.roleOf(personId);
    if (!role) throw new Error(`Unknown person ${personId}`);
    const patients = this.patientsOf(personId);
    const applied = [];
    for (const c of changes) {
      const { table, op = 'upsert', row } = c;
      if (!WRITABLE[role]?.has(table)) throw new Error(`${role} cannot write ${table}`);
      const existing = this.sql.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(row.id);
      const patientId = row.patient_id ?? existing?.patient_id;
      if (!patients.includes(patientId)) throw new Error(`Not in ${patientId}'s care circle`);
      if (op === 'delete') this.delete(table, row.id, personId);
      else if (existing) this.update(table, row.id, row, personId);
      else this.insert(table, row, personId);
      applied.push(row.id);
    }
    return { cursor: this.cursor(), applied };
  }

  /* -------------------------------------------------------------- writes (log every change) */

  #write(table, row) {
    const cols = this.columns[table].filter((c) => c in row);
    const vals = cols.map((c) => (row[c] !== null && typeof row[c] === 'object' ? JSON.stringify(row[c]) : row[c] ?? null));
    this.sql
      .prepare(`INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')}) ON CONFLICT(id) DO UPDATE SET ${cols.map((c) => `${c}=excluded.${c}`).join(',')}`)
      .run(...vals);
  }

  #log(table, id, op, actor) {
    const row = op === 'delete' ? null : this.sql.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id);
    const patientId = row?.patient_id ?? (table === 'patients' ? id : null);
    this.sql
      .prepare('INSERT INTO change_log (tbl, row_id, op, patient_id, actor_id, at, data) VALUES (?,?,?,?,?,?,?)')
      .run(table, id, op, patientId, actor ?? this.actor, new Date().toISOString(), row ? JSON.stringify(row) : null);
  }

  insert(table, row, actor) {
    this.#write(table, { ...row, updated_at: new Date().toISOString() });
    this.#log(table, row.id, 'upsert', actor);
  }

  update(table, id, patch, actor) {
    this.#write(table, { ...patch, id, updated_at: new Date().toISOString() });
    this.#log(table, id, 'upsert', actor);
  }

  delete(table, id, actor) {
    const row = this.sql.prepare(`SELECT patient_id FROM ${table} WHERE id = ?`).get(id);
    this.sql.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
    this.sql
      .prepare('INSERT INTO change_log (tbl, row_id, op, patient_id, actor_id, at, data) VALUES (?,?,?,?,?,?,NULL)')
      .run(table, id, 'delete', row?.patient_id ?? null, actor ?? this.actor, new Date().toISOString());
  }

  /**
   * A db view for the shared builders/actions acting as `actorId`: reads see only the rows
   * this person may see (so a caregiver's agent can't read the family's payments), writes are logged.
   */
  as(actorId) {
    let snap = null;
    const fresh = () => (snap ??= this.snapshot(actorId).tables);
    return {
      rows: (t) => fresh()[t] ?? [],
      insert: (t, r) => {
        this.insert(t, r, actorId);
        snap = null;
      },
      update: (t, id, p) => {
        this.update(t, id, p, actorId);
        snap = null;
      },
    };
  }

  /**
   * Run a read-only SELECT for the agent, against an in-memory copy that holds only
   * the rows this person may see. So the model can explore freely but never see
   * another family's data or change anything.
   */
  scopedQuery(personId, query, limit = 50) {
    const q = String(query).trim().replace(/;+\s*$/, '');
    if (!/^(select|with)\b/i.test(q) || q.includes(';')) throw new Error('Only a single SELECT statement is allowed.');
    const mem = new DatabaseSync(':memory:');
    try {
      mem.exec(schema);
      const snap = this.snapshot(personId).tables;
      for (const [t, rows] of Object.entries(snap)) {
        const cols = this.columns[t];
        const stmt = mem.prepare(`INSERT INTO ${t} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`);
        for (const r of rows) stmt.run(...cols.map((c) => r[c] ?? null));
      }
      return mem.prepare(q).all().slice(0, limit);
    } finally {
      mem.close();
    }
  }

  /** Column list per table, for the agent's system prompt. */
  schemaText() {
    return TABLES.map((t) => `${t}(${this.columns[t].join(', ')})`).join('\n');
  }
}
