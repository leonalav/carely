# Carely shared database (provisional)

One database links the three parties around each elder:

- **Patient**: the elder (Mrs. Lan) on the large-text Elderly app.
- **Family**: Minh (admin, pays 60%), Trang (pays 40%), Mai.
- **Caregivers**: Minh Anh (primary), Huong (backup), and anyone booked later.

It is SQLite (`node:sqlite`, no native dependencies) behind the Carely server in `server/`.
The schema is in [`server/schema.sql`](../server/schema.sql) and the demo seed in [`server/core/seed.js`](../server/core/seed.js).

## Tables

```mermaid
erDiagram
  people ||--o| patients : "is a"
  people ||--o| caregivers : "is a"
  patients ||--o{ care_circle : has
  people ||--o{ care_circle : "belongs to"
  patients ||--o{ medications : takes
  medications ||--o{ med_schedules : "scheduled at"
  med_schedules ||--o{ dose_logs : "one per dose"
  patients ||--o{ vitals : measured
  patients ||--o{ alerts : raises
  patients ||--o{ bookings : "booked for"
  bookings ||--o| visits : creates
  caregivers ||--o{ visits : works
  visits ||--o{ visit_tasks : checklist
  visits ||--o{ notes : handover
  patients ||--o{ appointments : has
  patients ||--o{ orders : "pharmacy refills"
  patients ||--o{ payments : "care costs"
  payments ||--o{ payment_splits : "shared by family"
  patients ||--o{ wallet_topups : funds
  patients ||--o{ documents : vault
  patients ||--o{ messages : "family board"
```

| Group | Tables | Written by |
| --- | --- | --- |
| People | `people`, `patients`, `caregivers`, `care_circle` | Family admin |
| Medicines | `medications`, `med_schedules`, `dose_logs` | Patient taps “I took it”, caregiver confirms, family edits |
| Health | `vitals`, `alerts` | Wearable, caregiver, patient (SOS) |
| Care work | `bookings`, `visits`, `visit_tasks`, `notes`, `appointments` | Family books; caregiver checks in, ticks tasks, writes notes |
| Money | `orders`, `payments`, `payment_splits`, `wallet_topups` | Family only |
| Family hub | `documents`, `messages` | Everyone (documents: family) |
| Sync | `change_log` | The server, on every write |

`care_circle.pay_share` is each family member's share of costs; payments are split into `payment_splits` when they are made.

## Who can see and change what

Access is per care circle: you only see rows for patients you are linked to.

| | Reads | Writes |
| --- | --- | --- |
| Patient | Everything about themselves except `payment_splits`, `wallet_topups` | `dose_logs`, `vitals`, `alerts`, `messages` |
| Caregiver | Patients in their circle, but no `payments`, `payment_splits`, `wallet_topups`, `documents` | `dose_logs`, `vitals`, `alerts`, `messages`, `visits`, `visit_tasks`, `notes`, `bookings` |
| Family | Everything for their patients | Everything for their patients except the `people` / `caregivers` directory |

The rules live in `HIDDEN` and `WRITABLE` in [`server/db.js`](../server/db.js). The agent uses the same rules: its artifact builders and its SQL tool only see the caller's rows.
Booking a caregiver from outside the circle adds them to it, so the booking reaches their app.

Identity is a provisional header, `X-Carely-User: lan | minh | trang | mai | minh-anh | huong | tuan`. Replace it with real sign-in (phone OTP) before going beyond a demo.

## Sync

Every write goes through the server and is appended to `change_log` (`seq`, table, row id, op, patient, actor, full row JSON).

1. **Start**: `GET /api/snapshot` returns every row the person may see and the current `cursor` (last `seq`).
2. **Stay current**: `GET /api/changes?since=<cursor>` every 3 seconds returns newer changes (only ones the person may see) and the new cursor. The app applies upserts and deletes by row id.
3. **Write**: `POST /api/mutate {changes: [{table, op: "upsert" | "delete", row}]}`. The app applies the change at once, then sends it; the server checks permissions, writes, and logs it.
4. **Actions** (artifact buttons that move money or book people): `POST /api/actions {intent, payload}` runs on the server: `confirm_booking`, `place_order`, `ack_alert`, `send_reminder`, `rate_visit`, plus `show` / `draft_*`, which only build a new artifact.

Conflicts are last-writer-wins in server order. Rows are keyed by ids the client can generate, so retries are idempotent.

Without a reachable server the app runs on the same seed locally ("Demo data on this phone"), so every screen still works offline.

## What syncs in the app today

| Action | On | Shows up on |
| --- | --- | --- |
| “I took it” | Elderly home | Family home and Medications (x/4 taken, who and when), the Carely AI medication card |
| SOS | Elderly home | Red banner on Family home and Caregiver home; either can acknowledge |
| Check in, tick tasks | Caregiver home / Active shift | Family home live visit card (“On site since…”, “2/6 tasks done • …”) |
| Save vitals, complete shift | Active shift | Family vitals tiles, visit report, AI charts |
| Confirm booking | Carely AI (booking card) | Caregiver home “New bookings”, family calendar, spending |
| Order refill | Carely AI (refill card) | Medicine stock, spending |
