-- Carely provisional database (SQLite).
-- One care circle links a patient (the elder), family members and caregivers.
-- Every write goes through the server, which appends it to change_log; all three apps
-- pull changes from there (see docs/database.md for the sync protocol).
-- Times are ISO-8601 UTC strings; money is whole VND.

-- People -------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS people (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('patient', 'family', 'caregiver', 'clinician')),
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  phone TEXT,
  photo TEXT,
  lang TEXT DEFAULT 'vi',
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY REFERENCES people(id),
  dob TEXT,
  address TEXT,
  conditions TEXT,          -- JSON array
  care_needs TEXT,          -- JSON array
  diet TEXT,
  bp_target TEXT,
  sugar_target TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS caregivers (
  id TEXT PRIMARY KEY REFERENCES people(id),
  level TEXT,
  rating REAL,
  reviews INTEGER,
  rate_vnd INTEGER,
  districts TEXT,
  skills TEXT,              -- JSON array
  verified INTEGER DEFAULT 0,
  distance_km REAL,
  updated_at TEXT
);

-- Who belongs to whose care, and who pays what share.
CREATE TABLE IF NOT EXISTS care_circle (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  person_id TEXT NOT NULL REFERENCES people(id),
  relation TEXT,
  role TEXT NOT NULL CHECK (role IN ('patient', 'family_admin', 'family', 'caregiver')),
  pay_share INTEGER DEFAULT 0,   -- percent of care costs
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS care_circle_person ON care_circle(person_id);

-- Medicines ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS medications (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  name TEXT NOT NULL,
  strength TEXT,
  form TEXT,
  purpose TEXT,
  instructions TEXT,
  stock INTEGER DEFAULT 0,
  per_day INTEGER DEFAULT 1,
  pharmacy TEXT,
  pack_qty INTEGER,
  pack_price_vnd INTEGER,
  prescriber TEXT,
  active INTEGER DEFAULT 1,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS med_schedules (
  id TEXT PRIMARY KEY,
  medication_id TEXT NOT NULL REFERENCES medications(id),
  patient_id TEXT NOT NULL REFERENCES patients(id),
  time TEXT NOT NULL,       -- "HH:MM" Vietnam time
  dose TEXT,
  with_food TEXT,
  updated_at TEXT
);

-- One row per scheduled dose. Written by the patient ("I took it"), the caregiver or family.
CREATE TABLE IF NOT EXISTS dose_logs (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  medication_id TEXT NOT NULL REFERENCES medications(id),
  schedule_id TEXT REFERENCES med_schedules(id),
  due_at TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'taken', 'missed', 'skipped')),
  taken_at TEXT,
  recorded_by TEXT REFERENCES people(id),
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS dose_logs_due ON dose_logs(patient_id, due_at);

-- Health -------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vitals (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  kind TEXT NOT NULL CHECK (kind IN ('bp', 'sugar', 'spo2', 'pulse', 'weight', 'temp')),
  value1 REAL NOT NULL,     -- systolic for bp
  value2 REAL,              -- diastolic for bp
  unit TEXT,
  measured_at TEXT NOT NULL,
  recorded_by TEXT,         -- person id, or 'device' for the wearable
  source TEXT,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS vitals_kind_time ON vitals(patient_id, kind, measured_at);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  kind TEXT NOT NULL,       -- sos | fall | vitals | missed_dose | incident
  severity TEXT,            -- watch | alert | critical
  body TEXT,
  created_by TEXT,
  created_at TEXT,
  ack_by TEXT,
  ack_at TEXT,
  updated_at TEXT
);

-- Care work ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  requested_by TEXT REFERENCES people(id),
  caregiver_id TEXT REFERENCES caregivers(id),
  service TEXT,
  start_at TEXT,
  hours REAL,
  price_vnd INTEGER,
  status TEXT CHECK (status IN ('pending', 'confirmed', 'declined', 'cancelled')),
  payment_id TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS visits (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  caregiver_id TEXT REFERENCES caregivers(id),
  booking_id TEXT REFERENCES bookings(id),
  start_at TEXT NOT NULL,
  end_at TEXT NOT NULL,
  status TEXT CHECK (status IN ('scheduled', 'en_route', 'in_progress', 'completed', 'cancelled')),
  check_in_at TEXT,
  check_out_at TEXT,
  mood TEXT,
  summary TEXT,
  rating INTEGER,
  tip_vnd INTEGER DEFAULT 0,
  price_vnd INTEGER,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS visits_time ON visits(patient_id, start_at);
CREATE INDEX IF NOT EXISTS visits_caregiver ON visits(caregiver_id, start_at);

CREATE TABLE IF NOT EXISTS visit_tasks (
  id TEXT PRIMARY KEY,
  visit_id TEXT NOT NULL REFERENCES visits(id),
  patient_id TEXT NOT NULL REFERENCES patients(id),
  label TEXT NOT NULL,
  due_time TEXT,
  done_at TEXT,
  done_by TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  visit_id TEXT REFERENCES visits(id),
  author_id TEXT REFERENCES people(id),
  body TEXT,
  lang TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  kind TEXT,                -- clinic | video | home
  clinician TEXT,
  specialty TEXT,
  place TEXT,
  start_at TEXT,
  duration_min INTEGER,
  status TEXT,
  escort_id TEXT REFERENCES caregivers(id),
  prep TEXT,                -- JSON array
  updated_at TEXT
);

-- Money --------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  medication_id TEXT REFERENCES medications(id),
  qty INTEGER,
  price_vnd INTEGER,
  pharmacy TEXT,
  status TEXT,              -- placed | delivering | delivered | cancelled
  eta TEXT,
  created_by TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  payer_id TEXT REFERENCES people(id),
  amount_vnd INTEGER NOT NULL,
  method TEXT,
  purpose TEXT,
  category TEXT,            -- Caregiving | Medicine | Clinic | Therapy | ...
  ref_type TEXT,
  ref_id TEXT,
  status TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS payment_splits (
  id TEXT PRIMARY KEY,
  payment_id TEXT NOT NULL REFERENCES payments(id),
  patient_id TEXT NOT NULL REFERENCES patients(id),
  person_id TEXT NOT NULL REFERENCES people(id),
  share_pct INTEGER,
  amount_vnd INTEGER,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS wallet_topups (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  person_id TEXT REFERENCES people(id),
  amount_vnd INTEGER,
  method TEXT,
  created_at TEXT,
  updated_at TEXT
);

-- Family hub ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  title TEXT,
  category TEXT,
  uploaded_by TEXT,
  created_at TEXT,
  fields TEXT,              -- JSON object read by the scanner
  file_uri TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  from_id TEXT REFERENCES people(id),
  kind TEXT,                -- text | voice | photo | reminder | system
  body TEXT,
  media_uri TEXT,
  created_at TEXT,
  updated_at TEXT
);

-- Sync ---------------------------------------------------------------------------------
-- Append-only feed of every change. Clients keep the last seq they saw and ask for newer rows.
CREATE TABLE IF NOT EXISTS change_log (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  tbl TEXT NOT NULL,
  row_id TEXT NOT NULL,
  op TEXT NOT NULL CHECK (op IN ('upsert', 'delete')),
  patient_id TEXT,
  actor_id TEXT,
  at TEXT NOT NULL,
  data TEXT                 -- full row as JSON (null for delete)
);
CREATE INDEX IF NOT EXISTS change_log_patient ON change_log(patient_id, seq);
