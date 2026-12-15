// Keyword router used when no upstream model is configured (or it fails).
// It picks artifacts for a message and writes the reply from their summaries,
// so Carely AI still answers with real database numbers in a fully offline demo.

import { buildArtifact } from './artifacts.js';

const has = (t, re) => re.test(t);

function parseWhen(t) {
  const p = {};
  if (/\b(today|hôm nay)\b/.test(t)) p.day = 0;
  else if (/\b(day after tomorrow|ngày mốt)\b/.test(t)) p.day = 2;
  else if (/\b(tomorrow|ngày mai|mai)\b/.test(t)) p.day = 1;
  const dows = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dw = dows.findIndex((d) => t.includes(d));
  if (dw >= 0) {
    const today = new Date(Date.now() + 7 * 3600000).getUTCDay();
    p.day = (dw - today + 7) % 7 || 7;
  }
  const tm = t.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm|h|giờ)?\b(?!\s*(?:hours?|hrs?|tiếng|days?|tabs?|tablets?|mg|%))/);
  if (tm && (tm[3] || tm[2])) {
    let h = Number(tm[1]);
    if (tm[3] === 'pm' && h < 12) h += 12;
    if (tm[3] === 'am' && h === 12) h = 0;
    if (h <= 23) p.time = `${String(h).padStart(2, '0')}:${tm[2] ?? '00'}`;
  }
  const hrs = t.match(/(\d{1,2})\s*(?:hours?|hrs?|h\b|tiếng)/);
  if (hrs) p.hours = Number(hrs[1]);
  const range = t.match(/\b(\d{1,2})\s*(am|pm)?\s*(?:to|-|–|đến)\s*(\d{1,2})\s*(am|pm)?/);
  if (range) {
    let a = Number(range[1]);
    let b = Number(range[3]);
    const ap = range[2] ?? range[4];
    const bp = range[4] ?? range[2];
    if (ap === 'pm' && a < 12) a += 12;
    if (bp === 'pm' && b < 12) b += 12;
    if (b <= a && b < 12) b += 12;
    p.time = `${String(a).padStart(2, '0')}:00`;
    p.hours = b - a;
  }
  return p;
}

/** Decide which artifacts answer a message. */
export function plan(text, db) {
  const t = text.toLowerCase();
  const out = [];
  const add = (type, params = {}) => out.push({ type, params });
  const days = /\b(month|30|tháng)\b/.test(t) ? 30 : /\b(14|two weeks|2 weeks)\b/.test(t) ? 14 : 7;

  // Camera attachments sent to chat.
  const scan = text.match(/\[Attachment: (medicine|document|text) scan\][^\n]*\n?Selected text: "([^"]*)"/i);
  if (scan) {
    if (scan[1].toLowerCase() === 'medicine') add('medication_info', { name: scan[2] });
    else if (scan[1].toLowerCase() === 'document') add('documents', { query: scan[2].split(' ').slice(0, 2).join(' ') });
    if (out.length) return out;
  }

  if (has(t, /\b(sos|emergency|alert|cấp cứu|cảnh báo)\b/)) add('alert');
  if (has(t, /(blood pressure|\bbp\b|huyết áp)/)) add('vitals_chart', { metric: 'bp', days });
  if (has(t, /(sugar|glucose|đường huyết|đường)/)) add('vitals_chart', { metric: 'sugar', days });
  if (has(t, /(spo2|spo₂|oxygen|oxy)/)) add('vitals_chart', { metric: 'spo2', days });
  if (has(t, /(pulse|heart rate|nhịp tim)/)) add('vitals_chart', { metric: 'pulse', days });
  if (has(t, /(weight|cân nặng)/)) add('vitals_chart', { metric: 'weight', days: 30 });
  if (has(t, /\b(vitals|how is (she|he|mom|dad)|how's (she|mom)|health|sức khỏe|chỉ số)\b/) && !out.some((o) => o.type === 'vitals_chart')) add('vitals_snapshot');

  if (has(t, /(refill|reorder|order (her |his )?(meds|medicine|pills)|run(ning)? out|hết thuốc|mua thuốc)/)) {
    const med = db.rows('medications').find((m) => t.includes(m.name.toLowerCase()));
    add('refill_order', med ? { medication_id: med.id } : {});
  } else if (has(t, /(adherence|missed|forgot|quên)/)) add('adherence', { days: days === 7 ? 14 : days });
  else if (has(t, /(medication|medicine|\bmeds?\b|pills?|doses?|thuốc)/)) {
    const med = db.rows('medications').find((m) => t.includes(m.name.toLowerCase()));
    if (med && /(what is|what's|can she|là gì)/.test(t)) add('medication_info', { name: med.name });
    else add('medication_schedule', { day: /yesterday|hôm qua/.test(t) ? -1 : 0 });
  }

  if (has(t, /(book|hire|schedule a|need a caregiver|đặt|thuê)/) || (has(t, /(caregiver|người chăm)/) && has(t, /(free|available|tomorrow|find)/)) || has(t, /\b(anyone|someone|who)\b.*\b(free|available)\b/)) {
    const when = parseWhen(t);
    const cg = db.rows('people').find((x) => x.role === 'caregiver' && t.includes(x.short_name.toLowerCase()));
    if (cg) add('booking', { caregiver_id: cg.id, ...when });
    else add('caregiver_options', when);
  }

  const calendarAsk = has(t, /(calendar|upcoming|next week|what'?s on|schedule|lịch)/) || (has(t, /this week/) && !out.length);
  if (calendarAsk && !out.some((o) => ['medication_schedule', 'caregiver_options', 'booking'].includes(o.type))) add('calendar', { days: /today|hôm nay/.test(t) ? 1 : 7 });
  if (has(t, /(appointment|doctor|clinic|cardiolog|bác sĩ|khám)/)) add('appointment', /neuro/.test(t) ? { specialty: 'Neuro' } : {});

  if (has(t, /(where is|on (her|the) way|right now|live|arrive|đang ở|tới chưa)/)) add('live_visit');
  else if (has(t, /(visit|report|buổi chăm)/) || (has(t, /how was (her|his|the) (day|morning)/) && !out.length)) add('visit_report', /today|hôm nay/.test(t) ? { day: 0 } : {});

  if (has(t, /(spend|spent|cost|money|wallet|paid|split|bill|invoice|expense|chi phí|tiền)/)) add('spending', { days: days === 7 ? 30 : days });
  if (has(t, /(care plan|diet|needs|kế hoạch)/)) add('care_plan');
  if (has(t, /(document|prescription|lab|insurance|discharge|bhyt|giấy tờ|đơn thuốc)/)) add('documents', { query: (t.match(/(prescription|lab|insurance|discharge)/) || [])[1] ?? '' });

  if (!out.length) add('stats');
  return out.slice(0, 3);
}

/** Answer a message with artifacts + a reply built from their summaries. */
export function answerOffline(db, ctx, text) {
  const steps = plan(text, db);
  const built = steps.map((s) => buildArtifact(db, ctx, s.type, s.params)).filter((b) => b.artifact || b.summary);
  const artifacts = built.map((b) => b.artifact).filter(Boolean);
  const reply = built.map((b) => b.summary).join(' ');
  return { text: reply || 'I couldn’t find anything for that yet.', artifacts };
}
