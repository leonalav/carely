// What happens when someone taps a button on an artifact (Confirm booking, Order refill, ...).
// The agent never spends money or books on its own: it only proposes, and these run on a tap.
// Shared by the server and the app's offline mode. Writes go through db.insert / db.update,
// which record each change in the sync log so the other two parties see it.

import { buildArtifact, fmtVnd, vnTime } from './artifacts.js';

const uid = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function receipt(title, lines, status = 'success', ref = null) {
  return { id: uid('rcpt'), type: 'receipt', title, data: { status, lines, ref } };
}

function addPayment(db, ctx, { amount, purpose, category, ref_type, ref_id }) {
  const id = uid('pay');
  const now = ctx.now.toISOString();
  db.insert('payments', { id, patient_id: ctx.patientId, payer_id: ctx.actorId, amount_vnd: amount, method: 'Carely wallet', purpose, category, ref_type, ref_id, status: 'paid', created_at: now });
  db.rows('care_circle')
    .filter((c) => c.patient_id === ctx.patientId && c.pay_share > 0)
    .forEach((c) => db.insert('payment_splits', { id: `${id}-${c.person_id}`, payment_id: id, patient_id: ctx.patientId, person_id: c.person_id, share_pct: c.pay_share, amount_vnd: Math.round((amount * c.pay_share) / 100) }));
  return id;
}

function familyOnly(ctx) {
  if (ctx.role && ctx.role !== 'family') throw new Error('Only family members can approve payments.');
}

export const ACTIONS = {
  /** Re-render an artifact (e.g. "See other caregivers"). */
  show(db, ctx, p) {
    return buildArtifact(db, ctx, p.type, p.params);
  },

  draft_booking(db, ctx, p) {
    return buildArtifact(db, ctx, 'booking', p);
  },

  draft_refill(db, ctx, p) {
    return buildArtifact(db, ctx, 'refill_order', p);
  },

  confirm_booking(db, ctx, p) {
    familyOnly(ctx);
    const cg = db.rows('caregivers').find((c) => c.id === p.caregiver_id);
    const who = db.rows('people').find((x) => x.id === p.caregiver_id);
    if (!cg) throw new Error('Caregiver not found.');
    const hours = Number(p.hours) || 4;
    const start = p.start_at;
    const end = new Date(Date.parse(start) + hours * 3600000).toISOString();
    const clash = db.rows('visits').some((v) => v.caregiver_id === cg.id && v.status !== 'cancelled' && Date.parse(v.start_at) < Date.parse(end) && Date.parse(v.end_at) > Date.parse(start));
    if (clash) throw new Error(`${who?.short_name} was just booked for that time. Pick another caregiver or time.`);
    const price = cg.rate_vnd * hours;
    const bookingId = uid('bk');
    // A caregiver from outside the circle joins it, so the booking reaches their app.
    if (!db.rows('care_circle').some((c) => c.patient_id === ctx.patientId && c.person_id === cg.id)) {
      db.insert('care_circle', { id: `cc-${ctx.patientId}-${cg.id}`, patient_id: ctx.patientId, person_id: cg.id, relation: 'booked caregiver', role: 'caregiver', pay_share: 0 });
    }
    const visitId = uid('visit');
    const payId = addPayment(db, ctx, { amount: price, purpose: `Care visit booking (${who?.short_name})`, category: 'Caregiving', ref_type: 'booking', ref_id: bookingId });
    db.insert('bookings', { id: bookingId, patient_id: ctx.patientId, requested_by: ctx.actorId, caregiver_id: cg.id, service: p.service ?? 'Home care visit', start_at: start, hours, price_vnd: price, status: 'confirmed', payment_id: payId, created_at: ctx.now.toISOString() });
    db.insert('visits', { id: visitId, patient_id: ctx.patientId, caregiver_id: cg.id, booking_id: bookingId, start_at: start, end_at: end, status: 'scheduled', check_in_at: null, check_out_at: null, mood: null, summary: null, rating: null, tip_vnd: 0, price_vnd: price });
    db.insert('messages', { id: uid('msg'), patient_id: ctx.patientId, from_id: ctx.actorId, kind: 'system', body: `New booking: ${who?.short_name}, ${start.slice(0, 10)} ${vnTime(start)}–${vnTime(end)}.`, created_at: ctx.now.toISOString() });
    return {
      artifact: receipt('Booking confirmed', [
        { k: 'Caregiver', v: who?.name ?? cg.id },
        { k: 'When', v: `${start.slice(0, 10)} • ${vnTime(start)}–${vnTime(end)}` },
        { k: 'Paid', v: `${fmtVnd(price)} from Carely wallet` },
        { k: 'Shared with', v: 'Caregiver app & family hub' },
      ], 'success', bookingId),
      summary: `Booked ${who?.name} ${vnTime(start)}–${vnTime(end)} on ${start.slice(0, 10)} for ${fmtVnd(price)}. ${who?.short_name} sees it in the Jobs tab now.`,
    };
  },

  place_order(db, ctx, p) {
    familyOnly(ctx);
    const med = db.rows('medications').find((m) => m.id === p.medication_id);
    if (!med) throw new Error('Medicine not found.');
    const qty = Number(p.qty) || med.pack_qty;
    const price = Number(p.price) || Math.round((med.pack_price_vnd * qty) / med.pack_qty);
    const id = uid('ord');
    db.insert('orders', { id, patient_id: ctx.patientId, medication_id: med.id, qty, price_vnd: price, pharmacy: med.pharmacy, status: 'placed', eta: new Date(ctx.now.getTime() + 45 * 60000).toISOString(), created_by: ctx.actorId, created_at: ctx.now.toISOString() });
    addPayment(db, ctx, { amount: price, purpose: `${med.pharmacy}: ${med.name} ${med.strength} ×${qty}`, category: 'Medicine', ref_type: 'order', ref_id: id });
    db.update('medications', med.id, { stock: med.stock + qty });
    return {
      artifact: receipt('Refill ordered', [
        { k: 'Medicine', v: `${med.name} ${med.strength} × ${qty}` },
        { k: 'Pharmacy', v: med.pharmacy },
        { k: 'Paid', v: fmtVnd(price) },
        { k: 'Arrives', v: `~${vnTime(new Date(ctx.now.getTime() + 45 * 60000).toISOString())}` },
      ], 'success', id),
      summary: `Ordered ${qty} ${med.name} ${med.strength} from ${med.pharmacy} for ${fmtVnd(price)}, arriving in about 45 minutes.`,
    };
  },

  ack_alert(db, ctx, p) {
    const a = db.rows('alerts').find((x) => x.id === p.alert_id);
    if (!a) throw new Error('Alert not found.');
    db.update('alerts', a.id, { ack_by: ctx.actorId, ack_at: ctx.now.toISOString() });
    return { artifact: receipt('Alert acknowledged', [{ k: 'Alert', v: a.body }, { k: 'By', v: ctx.actorId }]), summary: 'Alert acknowledged; the family and caregiver see it as handled.' };
  },

  send_reminder(db, ctx, p) {
    const d = db.rows('dose_logs').find((x) => x.id === p.dose_id);
    const m = d && db.rows('medications').find((x) => x.id === d.medication_id);
    db.insert('messages', { id: uid('msg'), patient_id: ctx.patientId, from_id: ctx.actorId, kind: 'reminder', body: m ? `Nhắc bà uống ${m.name} ${m.strength} lúc ${vnTime(d.due_at)}.` : 'Nhắc bà uống thuốc.', created_at: ctx.now.toISOString() });
    return { artifact: receipt('Reminder sent', [{ k: 'To', v: 'Mrs. Lan’s phone (voice)' }, { k: 'Medicine', v: m ? `${m.name} ${m.strength} at ${vnTime(d.due_at)}` : '—' }]), summary: 'Voice reminder sent to her phone.' };
  },

  rate_visit(db, ctx, p) {
    db.update('visits', p.visit_id, { rating: Number(p.rating) || 5 });
    return { artifact: receipt('Thanks for rating', [{ k: 'Rating', v: `${Number(p.rating) || 5}★` }]), summary: 'Visit rated.' };
  },
};

/** Run a tapped artifact action. Returns { artifact, summary } or throws with a readable message. */
export function runAction(db, ctx, intent, payload) {
  const fn = ACTIONS[intent];
  if (!fn) throw new Error(`Unknown action ${intent}.`);
  return fn(db, ctx, payload ?? {});
}
