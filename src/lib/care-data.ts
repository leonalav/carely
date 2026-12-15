// Read helpers over the synced store, shared by the patient, family and caregiver screens.
// Because all three read and write the same rows, a change on one phone shows up on the others.

import { useMemo } from 'react';

import { vitalStatus, vnDay, vnTime } from '../../server/core/artifacts';
import { vnDate } from '../../server/core/seed';
import type { Row } from '../../server/core/types';
import { id, useStore, write } from '@/lib/store';

export { vnTime };

const today = () => vnDate(new Date());
const nowMs = () => new Date().getTime();

function personName(tables: Record<string, Row[]>, pid?: string | null) {
  return tables.people?.find((p) => p.id === pid);
}

/** Today's visit for a patient (or for a caregiver), its tasks and progress. */
export function useTodayVisit(opts: { patientId?: string; caregiverId?: string }) {
  const s = useStore();
  return useMemo(() => {
    const d = today();
    const visit = (s.tables.visits ?? []).find(
      (v) =>
        vnDay(v.start_at) === d &&
        v.status !== 'cancelled' &&
        (!opts.patientId || v.patient_id === opts.patientId) &&
        (!opts.caregiverId || v.caregiver_id === opts.caregiverId),
    );
    const tasks = visit ? (s.tables.visit_tasks ?? []).filter((t) => t.visit_id === visit.id).sort((a, b) => String(a.due_time).localeCompare(String(b.due_time))) : [];
    const done = tasks.filter((t) => t.done_at).length;
    const last = tasks.filter((t) => t.done_at).sort((a, b) => String(b.done_at).localeCompare(String(a.done_at)))[0];
    return { visit, tasks, done, total: tasks.length, last, caregiver: personName(s.tables, visit?.caregiver_id), patient: personName(s.tables, visit?.patient_id) };
  }, [s.tables, opts.patientId, opts.caregiverId]);
}

/** Latest reading of each vital. */
export function useLatestVitals(patientId: string) {
  const s = useStore();
  return useMemo(() => {
    const out: Record<string, { value: string; status: 'ok' | 'watch' | 'alert'; at: string; by: string } | undefined> = {};
    for (const kind of ['bp', 'sugar', 'spo2', 'pulse']) {
      const v = (s.tables.vitals ?? []).filter((x) => x.patient_id === patientId && x.kind === kind).sort((a, b) => b.measured_at.localeCompare(a.measured_at))[0];
      if (v)
        out[kind] = {
          value: kind === 'bp' ? `${v.value1}/${v.value2}` : String(v.value1),
          status: vitalStatus(kind, v.value1, v.value2),
          at: v.measured_at,
          by: v.recorded_by === 'device' ? 'Wearable' : personName(s.tables, v.recorded_by)?.short_name ?? '',
        };
    }
    return out;
  }, [s.tables, patientId]);
}

/** Today's doses with medicine names, in time order. */
export function useTodayDoses(patientId: string) {
  const s = useStore();
  return useMemo(() => {
    const d = today();
    const meds = s.tables.medications ?? [];
    const sched = s.tables.med_schedules ?? [];
    const doses = (s.tables.dose_logs ?? [])
      .filter((x) => x.patient_id === patientId && vnDay(x.due_at) === d)
      .sort((a, b) => a.due_at.localeCompare(b.due_at))
      .map((x): Row => {
        const m = meds.find((mm) => mm.id === x.medication_id);
        const sc = sched.find((ss) => ss.id === x.schedule_id);
        return {
          ...x,
          time: vnTime(x.due_at),
          name: m ? `${m.name} ${m.strength}` : x.medication_id,
          purpose: m?.purpose ?? '',
          withFood: sc?.with_food ?? '',
          dose: sc?.dose ?? '1 tab',
          byName: x.recorded_by ? (x.recorded_by === patientId ? 'self' : personName(s.tables, x.recorded_by)?.short_name) : null,
        };
      });
    const next = doses.find((x) => x.status === 'pending');
    return { doses, taken: doses.filter((x) => x.status === 'taken').length, total: doses.length, next };
  }, [s.tables, patientId]);
}

export function markDoseTaken(doseId: string, by: string) {
  write('dose_logs', { id: doseId, status: 'taken', taken_at: new Date().toISOString(), recorded_by: by });
}

/** Unacknowledged alerts for the patients this person can see. */
export function useOpenAlerts(patientId?: string) {
  const s = useStore();
  return useMemo(
    () =>
      (s.tables.alerts ?? [])
        .filter((a) => !a.ack_at && (!patientId || a.patient_id === patientId))
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((a): Row => ({ ...a, who: personName(s.tables, a.created_by)?.short_name ?? 'Device', patient: personName(s.tables, a.patient_id)?.short_name })),
    [s.tables, patientId],
  );
}

export function raiseSos(patientId: string, by: string) {
  const alertId = id('sos');
  write('alerts', { id: alertId, patient_id: patientId, kind: 'sos', severity: 'critical', body: 'SOS pressed on the Carely app. Location shared.', created_by: by, created_at: new Date().toISOString(), ack_by: null, ack_at: null });
  return alertId;
}

export function ackAlert(alertId: string, by: string) {
  write('alerts', { id: alertId, ack_by: by, ack_at: new Date().toISOString() });
}

/** Upcoming visits for a caregiver (bookings made in Carely AI or the Book tab land here). */
export function useCaregiverJobs(caregiverId: string) {
  const s = useStore();
  return useMemo(() => {
    const now = nowMs();
    return (s.tables.visits ?? [])
      .filter((v) => v.caregiver_id === caregiverId && v.status === 'scheduled' && Date.parse(v.start_at) > now)
      .sort((a, b) => a.start_at.localeCompare(b.start_at))
      .map((v): Row => {
        const b = (s.tables.bookings ?? []).find((x) => x.id === v.booking_id);
        return { ...v, booking: b, patient: personName(s.tables, v.patient_id), requestedBy: personName(s.tables, b?.requested_by) };
      });
  }, [s.tables, caregiverId]);
}

/** Most recent completed visit. */
export function useLastVisit(patientId: string) {
  const s = useStore();
  return useMemo(
    () => (s.tables.visits ?? []).filter((v) => v.patient_id === patientId && v.status === 'completed').sort((a, b) => b.start_at.localeCompare(a.start_at))[0],
    [s.tables, patientId],
  );
}
