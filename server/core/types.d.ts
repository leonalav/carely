// Types for the shared Carely core (seed, artifacts, actions, router), used by the app's TypeScript.

export type Row = { id: string; [key: string]: any };
export type Tables = Record<string, Row[]>;

/** The database view the builders and actions work on (SQLite on the server, the app's store offline). */
export interface CoreDb {
  rows(table: string): Row[];
  insert(table: string, row: Row): void;
  update(table: string, id: string, patch: Record<string, any>): void;
}

export interface CoreCtx {
  patientId: string;
  actorId: string;
  role?: 'patient' | 'family' | 'caregiver';
  now: Date;
}

export interface ArtifactAction {
  id: string;
  label: string;
  intent: string;
  style?: 'primary' | 'secondary';
  payload?: Record<string, any>;
}

export type ArtifactType =
  | 'vitals_chart'
  | 'vitals_snapshot'
  | 'medication_schedule'
  | 'adherence'
  | 'refill_order'
  | 'medication_info'
  | 'caregiver_options'
  | 'booking'
  | 'calendar'
  | 'visit_report'
  | 'live_visit'
  | 'appointment'
  | 'spending'
  | 'alert'
  | 'care_plan'
  | 'documents'
  | 'stats'
  | 'table'
  | 'receipt';

export interface Artifact {
  id: string;
  type: ArtifactType;
  title: string;
  subtitle?: string;
  data: any;
  actions?: ArtifactAction[];
}

export interface Built {
  artifact: Artifact | null;
  summary: string;
}
