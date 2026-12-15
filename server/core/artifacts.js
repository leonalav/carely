// Artifact builders: turn database rows into the structured cards Carely AI shows in chat.
// Shared by the server agent and the app's offline agent. Each builder reads only through
// `db.rows(table)`, so it works on SQLite rows and on the app's local store alike.
//
// Every builder returns { artifact, summary }:
//   artifact = { id, type, title, subtitle?, data, actions? }  (see docs/artifacts.md)
//   summary  = one plain sentence with the key numbers, for the agent to quote.

import { vnDate } from './seed.js';

const VN = 7 * 3600 * 1000;
const DAY = 86400000;

export const fmtVnd = (n) => `${Math.round(n).toLocaleString('en-US')}₫`;
export const vnTime = (iso) => new Date(new Date(iso).getTime() + VN).toISOString().slice(11, 16);
export const vnDay = (iso) => new Date(new Date(iso).getTime() + VN).toISOString().slice(0, 10);
const dayLabel = (date, now) => {
  const diff = Math.round((Date.parse(date) - Date.parse(vnDate(now))) / DAY);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return new Date(date + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
};
/** "today"/"tomorrow" in a sentence; other days read "on Fri 18 Dec". */
const rel = (date, now) => {
  const l = dayLabel(date, now);
  return /^(Today|Tomorrow|Yesterday)$/.test(l) ? l.toLowerCase() : `on ${l}`;
};
const uid = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const json = (v, d) => {
  if (v == null) return d;
  if (typeof v !== 'string') return v;
  try {
    return JSON.parse(v);
  } catch {
    return d;
  }
};
const round1 = (n) => Math.round(n * 10) / 10;

function person(db, id) {
  return db.rows('people').find((p) => p.id === id);
}
function patientName(db, ctx) {
  return person(db, ctx.patientId)?.short_name ?? 'your parent';
}

/* ------------------------------------------------------------------ vitals */

export const METRICS = {
  bp: { label: 'Blood pressure', unit: 'mmHg', target: { min: 90, max: 130, min2: 60, max2: 80 } },
  sugar: { label: 'Fasting sugar', unit: 'mg/dL', target: { min: 80, max: 130 } },
  spo2: { label: 'SpO₂', unit: '%', target: { min: 95, max: 100 } },
  pulse: { label: 'Pulse', unit: 'bpm', target: { min: 60, max: 100 } },
  weight: { label: 'Weight', unit: 'kg', target: null },
};

export function vitalStatus(kind, v1, v2) {
  if (kind === 'bp') return v1 >= 140 || v2 >= 90 ? 'alert' : v1 >= 130 || v2 >= 80 ? 'watch' : 'ok';
  if (kind === 'sugar') return v1 > 180 || v1 < 70 ? 'alert' : v1 > 130 ? 'watch' : 'ok';
  if (kind === 'spo2') return v1 < 92 ? 'alert' : v1 < 95 ? 'watch' : 'ok';
  if (kind === 'pulse') return v1 > 110 || v1 < 50 ? 'alert' : v1 > 100 || v1 < 60 ? 'watch' : 'ok';
  return 'ok';
}
const fmtVital = (kind, v1, v2) => (kind === 'bp' ? `${v1}/${v2}` : `${v1}`);

function vitalsChart(db, ctx, p = {}) {
  const metric = METRICS[p.metric] ? p.metric : 'bp';
  const days = Math.min(Math.max(Number(p.days) || 7, 1), 90);
  const since = ctx.now.getTime() - days * DAY;
  const rows = db
    .rows('vitals')
    .filter((v) => v.patient_id === ctx.patientId && v.kind === metric && Date.parse(v.measured_at) >= since)
    .sort((a, b) => a.measured_at.localeCompare(b.measured_at));
  const m = METRICS[metric];
  const points = rows.map((v) => ({ t: v.measured_at, v: v.value1, v2: v.value2 ?? undefined, status: vitalStatus(metric, v.value1, v.value2) }));
  const avg = (k) => (points.length ? round1(points.reduce((s, x) => s + (x[k] ?? 0), 0) / points.length) : null);
  const half = Math.floor(points.length / 2);
  const mean = (arr) => (arr.length ? arr.reduce((s, x) => s + x.v, 0) / arr.length : 0);
  const delta = points.length > 3 ? round1(mean(points.slice(half)) - mean(points.slice(0, half))) : 0;
  const out = points.filter((x) => x.status !== 'ok').sort((a, b) => b.v - a.v);
  const stats = {
    avg: avg('v') ?? 0,
    avg2: metric === 'bp' ? avg('v2') : undefined,
    min: points.length ? Math.min(...points.map((x) => x.v)) : null,
    max: points.length ? Math.max(...points.map((x) => x.v)) : null,
    count: points.length,
    outOfRange: out.length,
    trend: Math.abs(delta) < 1 ? 'flat' : delta > 0 ? 'up' : 'down',
    delta,
  };
  const avgTxt = metric === 'bp' ? `${Math.round(stats.avg)}/${Math.round(stats.avg2 ?? 0)}` : `${stats.avg}`;
  const name = patientName(db, ctx);
  return {
    artifact: {
      id: uid('chart'),
      type: 'vitals_chart',
      title: `${m.label} • last ${days} days`,
      subtitle: name,
      data: { metric, label: m.label, unit: m.unit, days, points, target: m.target, stats, outOfRangePoints: out.map((x) => ({ t: x.t, v: x.v, v2: x.v2 })) },
    },
    summary: points.length
      ? `${name}’s ${m.label.toLowerCase()} averaged ${avgTxt} ${m.unit} over ${days} days (${points.length} readings, range ${stats.min}–${stats.max}${metric === 'bp' ? ' systolic' : ''}); ${out.length} reading${out.length === 1 ? '' : 's'} outside target${out[0] ? `, e.g. ${fmtVital(metric, out[0].v, out[0].v2)} ${rel(vnDay(out[0].t), ctx.now)}` : ''}; trend ${stats.trend}.`
      : `No ${m.label.toLowerCase()} readings in the last ${days} days.`,
  };
}

function vitalsSnapshot(db, ctx) {
  const items = ['bp', 'sugar', 'spo2', 'pulse'].map((kind) => {
    const last = db
      .rows('vitals')
      .filter((v) => v.patient_id === ctx.patientId && v.kind === kind)
      .sort((a, b) => b.measured_at.localeCompare(a.measured_at))[0];
    if (!last) return { metric: kind, label: METRICS[kind].label, value: '—', unit: METRICS[kind].unit, status: 'ok', at: null, by: null };
    return {
      metric: kind,
      label: METRICS[kind].label,
      value: fmtVital(kind, last.value1, last.value2),
      unit: METRICS[kind].unit,
      status: vitalStatus(kind, last.value1, last.value2),
      at: last.measured_at,
      by: last.recorded_by === 'device' ? 'Wearable' : person(db, last.recorded_by)?.short_name ?? last.recorded_by,
    };
  });
  const flagged = items.filter((i) => i.status !== 'ok');
  return {
    artifact: { id: uid('snap'), type: 'vitals_snapshot', title: 'Latest vitals', subtitle: patientName(db, ctx), data: { items } },
    summary: `Latest vitals: ${items.map((i) => `${i.label} ${i.value} ${i.unit}`).join(', ')}${flagged.length ? `; ${flagged.map((f) => f.label).join(', ')} need watching` : '; all within target'}.`,
  };
}

/* ------------------------------------------------------------------ medications */

function medsOf(db, ctx) {
  return db.rows('medications').filter((m) => m.patient_id === ctx.patientId && Number(m.active) !== 0);
}

function medicationSchedule(db, ctx, p = {}) {
  const day = vnDate(ctx.now, Number(p.day) || 0);
  const meds = medsOf(db, ctx);
  const doses = db
    .rows('dose_logs')
    .filter((d) => d.patient_id === ctx.patientId && vnDay(d.due_at) === day)
    .sort((a, b) => a.due_at.localeCompare(b.due_at))
    .map((d) => {
      const m = meds.find((x) => x.id === d.medication_id);
      const s = db.rows('med_schedules').find((x) => x.id === d.schedule_id);
      const late = d.status === 'pending' && Date.parse(d.due_at) + 3600000 < ctx.now.getTime();
      return {
        id: d.id,
        time: vnTime(d.due_at),
        med: m ? `${m.name} ${m.strength}` : d.medication_id,
        dose: s?.dose ?? '1 tab',
        withFood: s?.with_food ?? '',
        status: late ? 'late' : d.status,
        by: d.recorded_by ? (d.recorded_by === ctx.patientId ? 'Self' : person(db, d.recorded_by)?.short_name ?? d.recorded_by) : null,
        at: d.taken_at,
      };
    });
  const adh = adherenceNumbers(db, ctx, 7);
  const taken = doses.filter((d) => d.status === 'taken').length;
  const next = doses.find((d) => d.status === 'pending' || d.status === 'late');
  return {
    artifact: {
      id: uid('meds'),
      type: 'medication_schedule',
      title: `Medications • ${dayLabel(day, ctx.now)}`,
      subtitle: patientName(db, ctx),
      data: { date: day, doses, adherence7d: adh.overall },
      actions: next ? [{ id: 'remind', label: `Send voice reminder (${next.time})`, intent: 'send_reminder', payload: { dose_id: next.id } }] : [],
    },
    summary: `${dayLabel(day, ctx.now)}: ${taken} of ${doses.length} doses taken${next ? `, next is ${next.med} at ${next.time}${next.status === 'late' ? ' (late)' : ''}` : ''}; 7-day adherence ${adh.overall}%.`,
  };
}

function adherenceNumbers(db, ctx, days) {
  const since = ctx.now.getTime() - days * DAY;
  const logs = db.rows('dose_logs').filter((d) => d.patient_id === ctx.patientId && Date.parse(d.due_at) >= since && d.status !== 'pending');
  const pct = (arr) => (arr.length ? Math.round((arr.filter((d) => d.status === 'taken').length / arr.length) * 100) : 100);
  const perMed = medsOf(db, ctx).map((m) => {
    const l = logs.filter((d) => d.medication_id === m.id);
    return { name: `${m.name} ${m.strength}`, pct: pct(l), taken: l.filter((d) => d.status === 'taken').length, total: l.length, missed: l.filter((d) => d.status === 'missed').map((d) => vnDay(d.due_at)) };
  });
  const daily = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = vnDate(ctx.now, -i);
    daily.push({ date: day, pct: pct(logs.filter((d) => vnDay(d.due_at) === day)) });
  }
  return { overall: pct(logs), perMed, daily };
}

function adherence(db, ctx, p = {}) {
  const days = Math.min(Math.max(Number(p.days) || 14, 3), 60);
  const a = adherenceNumbers(db, ctx, days);
  const missed = a.perMed.filter((m) => m.missed.length);
  return {
    artifact: { id: uid('adh'), type: 'adherence', title: `Adherence • last ${days} days`, subtitle: patientName(db, ctx), data: { days, ...a } },
    summary: `Adherence over ${days} days is ${a.overall}%${missed.length ? `; missed: ${missed.map((m) => `${m.name} ×${m.missed.length}`).join(', ')}` : ', no missed doses'}.`,
  };
}

function refillOrder(db, ctx, p = {}) {
  const meds = medsOf(db, ctx);
  const byName = p.name ? meds.find((m) => new RegExp(String(p.name).split(/\s/)[0], 'i').test(m.name)) : null;
  const med = meds.find((m) => m.id === p.medication_id) ?? byName ?? [...meds].sort((a, b) => a.stock / a.per_day - b.stock / b.per_day)[0];
  if (!med) return { artifact: null, summary: 'No active medications found.' };
  const daysLeft = Math.floor(med.stock / (med.per_day || 1));
  const qty = Number(p.qty) || med.pack_qty;
  const price = Math.round((med.pack_price_vnd * qty) / med.pack_qty);
  return {
    artifact: {
      id: uid('refill'),
      type: 'refill_order',
      title: `Refill ${med.name} ${med.strength}`,
      subtitle: `${med.pharmacy} • delivery ~45 min`,
      data: { med: { id: med.id, name: med.name, strength: med.strength, purpose: med.purpose }, stock: med.stock, perDay: med.per_day, daysLeft, qty, pharmacy: med.pharmacy, price, eta: '45 min', prescriber: med.prescriber },
      actions: [
        { id: 'order', label: `Order ${qty} tabs • ${fmtVnd(price)}`, intent: 'place_order', style: 'primary', payload: { medication_id: med.id, qty, price } },
      ],
    },
    summary: `${med.name} ${med.strength}: ${med.stock} tablets left (${daysLeft} day${daysLeft === 1 ? '' : 's'}). A ${qty}-tablet refill from ${med.pharmacy} costs ${fmtVnd(price)}, about 45 minutes.`,
  };
}

const INTERACTIONS = {
  amlodipine: 'Avoid grapefruit juice; may cause ankle swelling or dizziness when standing up.',
  metformin: 'Take with meals; avoid alcohol. Can upset the stomach at first.',
  atorvastatin: 'Avoid large amounts of grapefruit juice; report unexplained muscle pain.',
  donepezil: 'Take at night; may cause vivid dreams or nausea.',
  paracetamol: 'Safe with her current medicines at normal doses; max 3 g a day for older adults.',
  ibuprofen: 'Can raise blood pressure and affect kidneys; check with her doctor before using.',
};

function medicationInfo(db, ctx, p = {}) {
  const text = String(p.name ?? p.text ?? '');
  const word = text.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  const med = medsOf(db, ctx).find((m) => word.some((w) => m.name.toLowerCase().startsWith(w.slice(0, 6))));
  const known = Object.keys(INTERACTIONS).find((k) => word.some((w) => k.startsWith(w.slice(0, 6))));
  const name = med ? `${med.name} ${med.strength}` : text.trim() || 'Unknown medicine';
  const sched = med ? db.rows('med_schedules').filter((s) => s.medication_id === med.id) : [];
  return {
    artifact: {
      id: uid('medinfo'),
      type: 'medication_info',
      title: name,
      subtitle: med ? `Matches ${patientName(db, ctx)}’s prescription` : 'Not in her current prescriptions',
      data: {
        name,
        matched: !!med,
        purpose: med?.purpose ?? null,
        schedule: sched.map((s) => ({ time: s.time, dose: s.dose, withFood: s.with_food })),
        stock: med?.stock ?? null,
        prescriber: med?.prescriber ?? null,
        caution: INTERACTIONS[known ?? (med ? med.name.toLowerCase() : '')] ?? 'Check with her doctor or pharmacist before giving a new medicine.',
      },
      actions: med && med.stock / (med.per_day || 1) < 7 ? [{ id: 'refill', label: 'Order refill', intent: 'draft_refill', payload: { medication_id: med.id } }] : [],
    },
    summary: med
      ? `${name} is on ${patientName(db, ctx)}’s prescription for ${med.purpose.toLowerCase()}, taken ${sched.map((s) => s.time).join(' and ')}; ${med.stock} tablets left.`
      : `${name} is not one of ${patientName(db, ctx)}’s current prescriptions.`,
  };
}

/* ------------------------------------------------------------------ caregivers & booking */

function parseStart(ctx, p) {
  if (p.start_at) return p.start_at;
  const day = Number(p.day ?? 1);
  const time = /^\d{1,2}:\d{2}$/.test(p.time ?? '') ? p.time.padStart(5, '0') : '09:00';
  const local = new Date(ctx.now.getTime() + VN);
  const [h, m] = time.split(':').map(Number);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + day, h, m) - VN).toISOString();
}

function busy(db, caregiverId, start, end) {
  const s = Date.parse(start);
  const e = Date.parse(end);
  return db
    .rows('visits')
    .some((v) => v.caregiver_id === caregiverId && v.status !== 'cancelled' && Date.parse(v.start_at) < e && Date.parse(v.end_at) > s);
}

function caregiverOptions(db, ctx, p = {}) {
  const hours = Math.min(Math.max(Number(p.hours) || 4, 1), 12);
  const start = parseStart(ctx, p);
  const end = new Date(Date.parse(start) + hours * 3600000).toISOString();
  const circle = db.rows('care_circle').filter((c) => c.patient_id === ctx.patientId && c.role === 'caregiver').map((c) => c.person_id);
  const skill = p.skill ? String(p.skill).toLowerCase() : null;
  const options = db
    .rows('caregivers')
    .map((c) => {
      const pp = person(db, c.id);
      const skills = json(c.skills, []);
      return {
        id: c.id,
        name: pp?.name ?? c.id,
        photo: pp?.photo ?? null,
        level: c.level,
        rating: c.rating,
        reviews: c.reviews,
        rate: c.rate_vnd,
        price: c.rate_vnd * hours,
        distanceKm: c.distance_km,
        skills,
        preferred: circle.includes(c.id),
        available: !busy(db, c.id, start, end),
        match: skill ? skills.some((s) => s.toLowerCase().includes(skill)) : true,
      };
    })
    .filter((o) => o.match)
    .sort((a, b) => Number(b.available) - Number(a.available) || Number(b.preferred) - Number(a.preferred) || b.rating - a.rating);
  const best = options.find((o) => o.available);
  return {
    artifact: {
      id: uid('cgs'),
      type: 'caregiver_options',
      title: `Caregivers • ${dayLabel(vnDay(start), ctx.now)} ${vnTime(start)}–${vnTime(end)}`,
      subtitle: `${hours}h visit for ${patientName(db, ctx)}`,
      data: {
        start,
        end,
        hours,
        options: options.map((o) => ({ ...o, action: o.available ? { id: `pick-${o.id}`, label: 'Select', intent: 'draft_booking', payload: { caregiver_id: o.id, start_at: start, hours } } : null })),
      },
    },
    summary: `${options.filter((o) => o.available).length} of ${options.length} caregivers are free ${rel(vnDay(start), ctx.now)} ${vnTime(start)}–${vnTime(end)}${best ? `; best match ${best.name} (${best.rating}★, ${fmtVnd(best.price)} for ${hours}h)` : ''}.`,
  };
}

function booking(db, ctx, p = {}) {
  const hours = Math.min(Math.max(Number(p.hours) || 4, 1), 12);
  const start = parseStart(ctx, p);
  const end = new Date(Date.parse(start) + hours * 3600000).toISOString();
  const circleCg = db.rows('care_circle').find((c) => c.patient_id === ctx.patientId && c.role === 'caregiver');
  const cgId = p.caregiver_id ?? (p.caregiver ? db.rows('people').find((x) => x.role === 'caregiver' && x.name.toLowerCase().includes(String(p.caregiver).toLowerCase()))?.id : null) ?? circleCg?.person_id;
  const cg = db.rows('caregivers').find((c) => c.id === cgId);
  if (!cg) return caregiverOptions(db, ctx, p);
  const pp = person(db, cg.id);
  const subtotal = cg.rate_vnd * hours;
  const split = db
    .rows('care_circle')
    .filter((c) => c.patient_id === ctx.patientId && c.pay_share > 0)
    .map((c) => ({ name: person(db, c.person_id)?.short_name ?? c.person_id, pct: c.pay_share, amount: Math.round((subtotal * c.pay_share) / 100) }));
  const free = !busy(db, cg.id, start, end);
  return {
    artifact: {
      id: uid('book'),
      type: 'booking',
      title: `Book ${pp?.short_name ?? cg.id}`,
      subtitle: `${dayLabel(vnDay(start), ctx.now)} • ${vnTime(start)}–${vnTime(end)}`,
      data: {
        status: free ? 'draft' : 'unavailable',
        caregiver: { id: cg.id, name: pp?.name, photo: pp?.photo, level: cg.level, rating: cg.rating, reviews: cg.reviews },
        service: p.service ?? 'Home care visit',
        start,
        end,
        hours,
        rate: cg.rate_vnd,
        subtotal,
        total: subtotal,
        split,
        patient: patientName(db, ctx),
      },
      actions: free
        ? [
            { id: 'confirm', label: `Confirm & pay ${fmtVnd(subtotal)}`, intent: 'confirm_booking', style: 'primary', payload: { caregiver_id: cg.id, start_at: start, hours, service: p.service ?? 'Home care visit' } },
            { id: 'others', label: 'See other caregivers', intent: 'show', payload: { type: 'caregiver_options', params: { start_at: start, hours } } },
          ]
        : [{ id: 'others', label: 'See who is free', intent: 'show', payload: { type: 'caregiver_options', params: { start_at: start, hours } } }],
    },
    summary: free
      ? `${pp?.name} is free ${rel(vnDay(start), ctx.now)} ${vnTime(start)}–${vnTime(end)}: ${hours}h × ${fmtVnd(cg.rate_vnd)} = ${fmtVnd(subtotal)}${split.length ? `, split ${split.map((s) => `${s.name} ${s.pct}%`).join(' / ')}` : ''}. Waiting for your confirmation.`
      : `${pp?.name} is already booked ${rel(vnDay(start), ctx.now)} ${vnTime(start)}–${vnTime(end)}.`,
  };
}

/* ------------------------------------------------------------------ calendar, visits, appointments */

function calendar(db, ctx, p = {}) {
  const days = Math.min(Math.max(Number(p.days) || 7, 1), 31);
  const from = Number(p.from) || 0;
  const meds = db.rows('med_schedules').filter((s) => s.patient_id === ctx.patientId).sort((a, b) => a.time.localeCompare(b.time));
  const out = [];
  for (let i = 0; i < days; i++) {
    const date = vnDate(ctx.now, from + i);
    const events = [];
    db.rows('visits')
      .filter((v) => v.patient_id === ctx.patientId && vnDay(v.start_at) === date && v.status !== 'cancelled')
      .forEach((v) => events.push({ time: vnTime(v.start_at), end: vnTime(v.end_at), kind: 'visit', title: `Care visit • ${person(db, v.caregiver_id)?.short_name ?? ''}`, status: v.status }));
    db.rows('appointments')
      .filter((a) => a.patient_id === ctx.patientId && vnDay(a.start_at) === date && a.status !== 'cancelled')
      .forEach((a) => events.push({ time: vnTime(a.start_at), kind: 'appointment', title: `${a.specialty} • ${a.clinician}`, place: a.place, status: a.status }));
    db.rows('bookings')
      .filter((b) => b.patient_id === ctx.patientId && vnDay(b.start_at) === date && b.status === 'pending')
      .forEach((b) => events.push({ time: vnTime(b.start_at), kind: 'booking', title: `Booking request • ${person(db, b.caregiver_id)?.short_name ?? ''}`, status: 'pending' }));
    if (meds.length) events.push({ time: meds[0].time, kind: 'meds', title: `Medicines ${meds.map((m) => m.time).join(' · ')}`, status: 'reminder' });
    events.sort((a, b) => a.time.localeCompare(b.time));
    out.push({ date, label: dayLabel(date, ctx.now), events });
  }
  const appts = out.flatMap((d) => d.events.filter((e) => e.kind === 'appointment').map((e) => `${e.title} ${rel(d.date, ctx.now)} ${e.time}`));
  const visitsN = out.reduce((n, d) => n + d.events.filter((e) => e.kind === 'visit').length, 0);
  return {
    artifact: { id: uid('cal'), type: 'calendar', title: days === 1 ? dayLabel(out[0].date, ctx.now) : `Next ${days} days`, subtitle: patientName(db, ctx), data: { from: out[0].date, days: out } },
    summary: `${visitsN} care visit${visitsN === 1 ? '' : 's'} in the next ${days} days${appts.length ? `; appointments: ${appts.join('; ')}` : '; no doctor appointments'}.`,
  };
}

function visitFor(db, ctx, p) {
  const vs = db.rows('visits').filter((v) => v.patient_id === ctx.patientId);
  if (p.visit_id) return vs.find((v) => v.id === p.visit_id);
  if (p.day != null) return vs.find((v) => vnDay(v.start_at) === vnDate(ctx.now, Number(p.day)));
  return vs.filter((v) => v.status === 'completed').sort((a, b) => b.start_at.localeCompare(a.start_at))[0];
}

function visitReport(db, ctx, p = {}) {
  const v = visitFor(db, ctx, p);
  if (!v) return { artifact: null, summary: 'No visits found.' };
  const tasks = db.rows('visit_tasks').filter((t) => t.visit_id === v.id).sort((a, b) => a.due_time.localeCompare(b.due_time));
  const end = v.check_out_at ?? ctx.now.toISOString();
  const vit = db
    .rows('vitals')
    .filter((x) => x.patient_id === v.patient_id && x.measured_at >= v.start_at && x.measured_at <= end)
    .map((x) => ({ label: METRICS[x.kind]?.label ?? x.kind, value: fmtVital(x.kind, x.value1, x.value2), unit: x.unit, status: vitalStatus(x.kind, x.value1, x.value2) }));
  const notes = db.rows('notes').filter((n) => n.visit_id === v.id).map((n) => n.body);
  const cg = person(db, v.caregiver_id);
  const done = tasks.filter((t) => t.done_at).length;
  return {
    artifact: {
      id: uid('visit'),
      type: 'visit_report',
      title: `Visit report • ${dayLabel(vnDay(v.start_at), ctx.now)}`,
      subtitle: `${cg?.name ?? ''} • ${vnTime(v.start_at)}–${vnTime(v.end_at)}`,
      data: {
        visitId: v.id,
        status: v.status,
        caregiver: { id: v.caregiver_id, name: cg?.name, photo: cg?.photo },
        checkIn: v.check_in_at,
        checkOut: v.check_out_at,
        tasks: { done, total: tasks.length, items: tasks.map((t) => ({ label: t.label, time: t.due_time, done: !!t.done_at })) },
        vitals: vit,
        mood: v.mood,
        notes: notes.length ? notes : v.summary ? [v.summary] : [],
        rating: v.rating,
        tip: v.tip_vnd,
      },
      actions: v.status === 'completed' && !v.rating ? [{ id: 'rate', label: 'Rate 5★', intent: 'rate_visit', payload: { visit_id: v.id, rating: 5 } }] : [],
    },
    summary: `${dayLabel(vnDay(v.start_at), ctx.now)}’s visit with ${cg?.short_name}: checked in ${v.check_in_at ? vnTime(v.check_in_at) : '—'}${v.check_out_at ? `, out ${vnTime(v.check_out_at)}` : ''}; ${tasks.length ? `${done}/${tasks.length} tasks done; ` : ''}mood ${v.mood ?? 'not logged'}${vit.length ? `; vitals ${vit.map((x) => `${x.label} ${x.value}`).join(', ')}` : ''}.`,
  };
}

function liveVisit(db, ctx) {
  const today = vnDate(ctx.now);
  const v = db.rows('visits').find((x) => x.patient_id === ctx.patientId && vnDay(x.start_at) === today && x.status !== 'cancelled');
  if (!v) return { artifact: null, summary: 'No visit today.' };
  const tasks = db.rows('visit_tasks').filter((t) => t.visit_id === v.id).sort((a, b) => a.due_time.localeCompare(b.due_time));
  const next = tasks.find((t) => !t.done_at);
  const cg = person(db, v.caregiver_id);
  const done = tasks.filter((t) => t.done_at).length;
  const lastTask = tasks.filter((t) => t.done_at).sort((a, b) => b.done_at.localeCompare(a.done_at))[0];
  return {
    artifact: {
      id: uid('live'),
      type: 'live_visit',
      title: v.status === 'in_progress' ? 'Visit in progress' : v.status === 'completed' ? 'Visit finished' : 'Visit today',
      subtitle: `${cg?.name} • ${vnTime(v.start_at)}–${vnTime(v.end_at)}`,
      data: {
        visitId: v.id,
        status: v.status,
        caregiver: { id: v.caregiver_id, name: cg?.name, photo: cg?.photo, phone: cg?.phone },
        checkIn: v.check_in_at,
        tasksDone: done,
        tasksTotal: tasks.length,
        nextTask: next ? { label: next.label, time: next.due_time } : null,
        lastUpdate: lastTask ? { label: lastTask.label, at: lastTask.done_at } : null,
      },
      actions: [{ id: 'call', label: `Call ${cg?.short_name}`, intent: 'call', payload: { phone: cg?.phone } }],
    },
    summary: `${cg?.short_name}’s visit is ${v.status.replace('_', ' ')}${v.check_in_at ? ` (checked in ${vnTime(v.check_in_at)})` : ''}; ${done}/${tasks.length} tasks done${next ? `, next: ${next.label} at ${next.due_time}` : ''}.`,
  };
}

function appointment(db, ctx, p = {}) {
  const list = db
    .rows('appointments')
    .filter((a) => a.patient_id === ctx.patientId && a.status !== 'cancelled' && Date.parse(a.start_at) >= ctx.now.getTime() - 3600000)
    .sort((a, b) => a.start_at.localeCompare(b.start_at));
  const a = list.find((x) => x.id === p.id) ?? (p.specialty ? list.find((x) => new RegExp(p.specialty, 'i').test(x.specialty)) : null) ?? list[0];
  if (!a) return { artifact: null, summary: 'No upcoming appointments.' };
  const escort = a.escort_id ? person(db, a.escort_id) : null;
  return {
    artifact: {
      id: uid('appt'),
      type: 'appointment',
      title: `${a.specialty} • ${a.clinician}`,
      subtitle: `${dayLabel(vnDay(a.start_at), ctx.now)} ${vnTime(a.start_at)} • ${a.duration_min} min`,
      data: { id: a.id, kind: a.kind, clinician: a.clinician, specialty: a.specialty, place: a.place, start: a.start_at, durationMin: a.duration_min, escort: escort ? { id: escort.id, name: escort.name } : null, prep: json(a.prep, []) },
      actions: !escort && a.kind === 'clinic' ? [{ id: 'escort', label: 'Book an escort', intent: 'show', payload: { type: 'caregiver_options', params: { start_at: new Date(Date.parse(a.start_at) - 3600000).toISOString(), hours: 3 } } }] : [],
    },
    summary: `Next appointment: ${a.specialty} with ${a.clinician}, ${rel(vnDay(a.start_at), ctx.now)} ${vnTime(a.start_at)} at ${a.place}${escort ? `, escorted by ${escort.short_name}` : ''}.`,
  };
}

/* ------------------------------------------------------------------ money */

function spending(db, ctx, p = {}) {
  if (ctx.role === 'caregiver') return { artifact: null, summary: 'Care spending is only visible to the family.' };
  const days = Math.min(Math.max(Number(p.days) || 30, 7), 120);
  const since = ctx.now.getTime() - days * DAY;
  const pays = db.rows('payments').filter((x) => x.patient_id === ctx.patientId && x.status !== 'void');
  const recent = pays.filter((x) => Date.parse(x.created_at) >= since).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const total = recent.reduce((s, x) => s + x.amount_vnd, 0);
  const cats = {};
  recent.forEach((x) => (cats[x.category] = (cats[x.category] ?? 0) + x.amount_vnd));
  const splitRows = db.rows('payment_splits').filter((s) => recent.some((x) => x.id === s.payment_id));
  const byPerson = {};
  splitRows.forEach((s) => (byPerson[s.person_id] = (byPerson[s.person_id] ?? 0) + s.amount_vnd));
  const topups = db.rows('wallet_topups').filter((t) => t.patient_id === ctx.patientId).reduce((s, t) => s + t.amount_vnd, 0);
  const balance = topups - pays.reduce((s, x) => s + x.amount_vnd, 0);
  const shares = db.rows('care_circle').filter((c) => c.patient_id === ctx.patientId && c.pay_share > 0);
  return {
    artifact: {
      id: uid('spend'),
      type: 'spending',
      title: `Care spending • last ${days} days`,
      subtitle: patientName(db, ctx),
      data: {
        days,
        total,
        byCategory: Object.entries(cats)
          .map(([label, amount]) => ({ label, amount }))
          .sort((a, b) => b.amount - a.amount),
        split: shares.map((c) => ({ name: person(db, c.person_id)?.short_name ?? c.person_id, pct: c.pay_share, paid: byPerson[c.person_id] ?? 0 })),
        balance,
        recent: recent.slice(0, 5).map((x) => ({ title: x.purpose, amount: x.amount_vnd, date: vnDay(x.created_at), method: x.method })),
      },
      actions: balance < 2000000 ? [{ id: 'topup', label: 'Top up wallet', intent: 'open', payload: { href: '/family/wallet' } }] : [],
    },
    summary: `Spent ${fmtVnd(total)} on ${patientName(db, ctx)}’s care in the last ${days} days (${Object.entries(cats)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${k} ${fmtVnd(v)}`)
      .join(', ')}); wallet balance ${fmtVnd(balance)}.`,
  };
}

/* ------------------------------------------------------------------ alerts, plan, documents, overview */

function alertCard(db, ctx) {
  const list = db
    .rows('alerts')
    .filter((a) => a.patient_id === ctx.patientId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const a = list.find((x) => !x.ack_at) ?? list[0];
  if (!a) return { artifact: null, summary: 'No alerts.' };
  return {
    artifact: {
      id: uid('alert'),
      type: 'alert',
      title: a.kind === 'sos' ? 'SOS from ' + (person(db, a.created_by)?.short_name ?? 'patient') : a.kind === 'vitals' ? 'Vitals alert' : 'Alert',
      subtitle: `${dayLabel(vnDay(a.created_at), ctx.now)} ${vnTime(a.created_at)}`,
      data: { id: a.id, kind: a.kind, severity: a.severity, body: a.body, at: a.created_at, acknowledged: !!a.ack_at, ackBy: a.ack_by ? person(db, a.ack_by)?.short_name : null },
      actions: a.ack_at ? [] : [{ id: 'ack', label: 'Acknowledge', intent: 'ack_alert', style: 'primary', payload: { alert_id: a.id } }, { id: 'call115', label: 'Call 115', intent: 'call', payload: { phone: '115' } }],
    },
    summary: `${a.ack_at ? 'Last' : 'Open'} alert: ${a.body}${a.ack_at ? ` (acknowledged by ${person(db, a.ack_by)?.short_name})` : ''}.`,
  };
}

function carePlan(db, ctx) {
  const pt = db.rows('patients').find((x) => x.id === ctx.patientId);
  const sched = db.rows('med_schedules').filter((s) => s.patient_id === ctx.patientId);
  const meds = medsOf(db, ctx);
  return {
    artifact: {
      id: uid('plan'),
      type: 'care_plan',
      title: 'Care plan',
      subtitle: patientName(db, ctx),
      data: {
        conditions: json(pt?.conditions, []),
        needs: json(pt?.care_needs, []),
        diet: pt?.diet ?? '',
        targets: [
          { label: 'Blood pressure', value: pt?.bp_target ?? '' },
          { label: 'Fasting sugar', value: `${pt?.sugar_target ?? ''} mg/dL` },
        ],
        routine: sched
          .sort((a, b) => a.time.localeCompare(b.time))
          .map((s) => {
            const m = meds.find((x) => x.id === s.medication_id);
            return { time: s.time, label: `${m?.name} ${m?.strength} • ${s.with_food}` };
          }),
      },
    },
    summary: `Care plan: ${json(pt?.conditions, []).join(', ')}; diet ${pt?.diet}; BP target ${pt?.bp_target}.`,
  };
}

function documentsCard(db, ctx, p = {}) {
  const q = String(p.query ?? '').toLowerCase();
  const items = db
    .rows('documents')
    .filter((d) => d.patient_id === ctx.patientId)
    .filter((d) => !q || `${d.title} ${d.category}`.toLowerCase().includes(q.split(' ')[0]))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((d) => ({ id: d.id, title: d.title, category: d.category, date: vnDay(d.created_at), by: person(db, d.uploaded_by)?.short_name, fields: json(d.fields, {}) }));
  return {
    artifact: { id: uid('docs'), type: 'documents', title: q ? `Documents • “${q}”` : 'Document vault', subtitle: patientName(db, ctx), data: { items } },
    summary: `${items.length} document${items.length === 1 ? '' : 's'}${items[0] ? `, latest: ${items[0].title} (${items[0].date})` : ''}.`,
  };
}

function overview(db, ctx) {
  const bp = vitalsChart(db, ctx, { metric: 'bp', days: 7 }).artifact.data.stats;
  const adh = adherenceNumbers(db, ctx, 7).overall;
  const weekVisits = db.rows('visits').filter((v) => v.patient_id === ctx.patientId && v.status === 'completed' && Date.parse(v.start_at) >= ctx.now.getTime() - 7 * DAY).length;
  const spend = spending(db, ctx, { days: 30 }).artifact.data.total;
  const items = [
    { label: 'BP 7-day avg', value: `${Math.round(bp.avg)}/${Math.round(bp.avg2 ?? 0)}`, sub: `${bp.outOfRange} above target`, trend: bp.trend },
    { label: 'Med adherence', value: `${adh}%`, sub: 'last 7 days' },
    { label: 'Care visits', value: String(weekVisits), sub: 'last 7 days' },
    { label: 'Care spend', value: fmtVnd(spend), sub: 'last 30 days' },
  ];
  return {
    artifact: { id: uid('stats'), type: 'stats', title: `${patientName(db, ctx)} this week`, data: { items } },
    summary: `This week: BP avg ${items[0].value} (${bp.outOfRange} above target), adherence ${adh}%, ${weekVisits} care visits; ${fmtVnd(spend)} spent in 30 days.`,
  };
}

/** Builds a generic table artifact from rows (used by the server's SQL tool). */
export function tableArtifact(title, rows) {
  const columns = rows.length ? Object.keys(rows[0]) : [];
  return {
    id: uid('table'),
    type: 'table',
    title,
    data: { columns, rows: rows.slice(0, 50).map((r) => columns.map((c) => (r[c] == null ? '' : String(r[c])))) },
  };
}

export const BUILDERS = {
  vitals_chart: vitalsChart,
  vitals_snapshot: vitalsSnapshot,
  medication_schedule: medicationSchedule,
  adherence,
  refill_order: refillOrder,
  medication_info: medicationInfo,
  caregiver_options: caregiverOptions,
  booking,
  calendar,
  visit_report: visitReport,
  live_visit: liveVisit,
  appointment,
  spending,
  alert: alertCard,
  care_plan: carePlan,
  documents: documentsCard,
  stats: overview,
};

/** Parameters each artifact accepts (shown to the model in the tool description). */
export const ARTIFACT_PARAMS = {
  vitals_chart: '{ metric: "bp"|"sugar"|"spo2"|"pulse"|"weight", days?: number }',
  vitals_snapshot: '{}',
  medication_schedule: '{ day?: 0 today | -1 yesterday | 1 tomorrow }',
  adherence: '{ days?: number }',
  refill_order: '{ medication_id?: string, name?: string, qty?: number }',
  medication_info: '{ name: string }  (e.g. from a camera scan)',
  caregiver_options: '{ day?: days from today (1 = tomorrow), time?: "HH:MM", hours?: number, skill?: string }',
  booking: '{ caregiver_id?: string, caregiver?: name, day?: number, time?: "HH:MM", hours?: number, service?: string }',
  calendar: '{ days?: number, from?: days from today }',
  visit_report: '{ visit_id?: string, day?: days from today (-1 = yesterday) }',
  live_visit: '{}',
  appointment: '{ id?: string, specialty?: string }',
  spending: '{ days?: number }',
  alert: '{}',
  care_plan: '{}',
  documents: '{ query?: string }',
  stats: '{}  (weekly overview KPIs)',
};

export function buildArtifact(db, ctx, type, params) {
  const fn = BUILDERS[type];
  if (!fn) return { artifact: null, summary: `Unknown artifact type ${type}.` };
  return fn(db, ctx, params ?? {});
}
