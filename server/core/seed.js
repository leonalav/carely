// Provisional seed data for the shared Carely database.
// Shared by the server (SQLite) and the app (offline store), so both start from the same rows.
// All times are built in Vietnam time (UTC+7) relative to `now`, so the demo always looks current.

export const TABLES = [
  'people',
  'patients',
  'caregivers',
  'care_circle',
  'medications',
  'med_schedules',
  'dose_logs',
  'vitals',
  'visits',
  'visit_tasks',
  'bookings',
  'appointments',
  'orders',
  'payments',
  'payment_splits',
  'wallet_topups',
  'documents',
  'messages',
  'alerts',
  'notes',
];

const VN = 7 * 3600 * 1000;

/** Vietnam calendar day of `now`, shifted by `dayOffset`, at "HH:MM" Vietnam time → ISO string (UTC). */
export function vnAt(now, dayOffset, hhmm) {
  const local = new Date(now.getTime() + VN);
  const [h, m] = hhmm.split(':').map(Number);
  const utc = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + dayOffset, h, m) - VN;
  return new Date(utc).toISOString();
}

/** "YYYY-MM-DD" of a Vietnam calendar day. */
export function vnDate(now, dayOffset = 0) {
  return vnAt(now, dayOffset, '12:00').slice(0, 10);
}

/** Small deterministic random generator so the seed is the same everywhere. */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

export function buildSeed(now = new Date()) {
  const r = rng(20261215);
  const pick = (a, b) => Math.round(a + r() * (b - a));
  const vnNowMinutes = (() => {
    const l = new Date(now.getTime() + VN);
    return l.getUTCHours() * 60 + l.getUTCMinutes();
  })();
  const mins = (hhmm) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  };
  const at = (d, t) => vnAt(now, d, t);
  const ts = at(-30, '08:00');

  const people = [
    { id: 'lan', role: 'patient', name: 'Mrs. Nguyen Thi Lan', short_name: 'Mrs. Lan', phone: '+84 28 3930 1122', photo: 'lan', lang: 'vi' },
    { id: 'hung', role: 'patient', name: 'Mr. Tran Van Hung', short_name: 'Mr. Hung', phone: '+84 28 3822 4455', photo: null, lang: 'vi' },
    { id: 'minh', role: 'family', name: 'Nguyen Hoang Minh', short_name: 'Minh', phone: '+84 903 456 812', photo: 'minh', lang: 'en' },
    { id: 'mai', role: 'family', name: 'Le Thi Mai', short_name: 'Mai', phone: '+84 908 112 334', photo: null, lang: 'vi' },
    { id: 'trang', role: 'family', name: 'Nguyen Thu Trang', short_name: 'Trang', phone: '+84 912 778 201', photo: null, lang: 'en' },
    { id: 'minh-anh', role: 'caregiver', name: 'Tran Minh Anh', short_name: 'Minh Anh', phone: '+84 909 234 567', photo: 'minhAnh', lang: 'vi' },
    { id: 'huong', role: 'caregiver', name: 'Pham Thu Huong', short_name: 'Huong', phone: '+84 905 667 889', photo: 'huong', lang: 'vi' },
    { id: 'tuan', role: 'caregiver', name: 'Le Minh Tuan', short_name: 'Tuan', phone: '+84 918 445 120', photo: 'tuan', lang: 'vi' },
  ].map((p) => ({ ...p, updated_at: ts }));

  const patients = [
    {
      id: 'lan',
      dob: '1950-03-14',
      address: '214 Pasteur, Ward 6, District 3, HCMC',
      conditions: JSON.stringify(['Hypertension', 'Type 2 diabetes', 'Mild knee arthritis', 'Post-hospital recovery']),
      care_needs: JSON.stringify(['Medication reminders', 'Mobility assist', 'Clinic escort', 'Low-salt meals']),
      diet: 'Low-salt, low-sugar, soft foods',
      bp_target: '<130/80',
      sugar_target: '80-130',
      updated_at: ts,
    },
    {
      id: 'hung',
      dob: '1945-08-02',
      address: '18 Nguyen Hue, Ben Nghe, District 1, HCMC',
      conditions: JSON.stringify(['Early dementia', 'Hypertension']),
      care_needs: JSON.stringify(['Overnight supervision', 'Fall watch']),
      diet: 'Regular, extra fluids',
      bp_target: '<140/90',
      sugar_target: '80-140',
      updated_at: ts,
    },
  ];

  const caregivers = [
    { id: 'minh-anh', level: 'L2', rating: 4.94, reviews: 128, rate_vnd: 140000, districts: 'D1, D3, Phu Nhuan', skills: JSON.stringify(['Post-hospital', 'Diabetes care', 'Southern Vietnamese', 'Clinic escort']), verified: 1, distance_km: 1.2, updated_at: ts },
    { id: 'huong', level: 'L2', rating: 4.88, reviews: 96, rate_vnd: 130000, districts: 'D3, D10', skills: JSON.stringify(['Mobility assist', 'Meal prep', 'Physio routines']), verified: 1, distance_km: 2.4, updated_at: ts },
    { id: 'tuan', level: 'L3', rating: 4.91, reviews: 142, rate_vnd: 145000, districts: 'D1, Binh Thanh', skills: JSON.stringify(['Dementia L2', 'Overnight', 'Fall watch']), verified: 1, distance_km: 3.1, updated_at: ts },
  ];

  const care_circle = [
    { id: 'cc-lan-lan', patient_id: 'lan', person_id: 'lan', relation: 'self', role: 'patient', pay_share: 0 },
    { id: 'cc-lan-minh', patient_id: 'lan', person_id: 'minh', relation: 'son', role: 'family_admin', pay_share: 60 },
    { id: 'cc-lan-trang', patient_id: 'lan', person_id: 'trang', relation: 'daughter', role: 'family', pay_share: 40 },
    { id: 'cc-lan-mai', patient_id: 'lan', person_id: 'mai', relation: 'daughter-in-law', role: 'family', pay_share: 0 },
    { id: 'cc-lan-minh-anh', patient_id: 'lan', person_id: 'minh-anh', relation: 'primary caregiver', role: 'caregiver', pay_share: 0 },
    { id: 'cc-lan-huong', patient_id: 'lan', person_id: 'huong', relation: 'backup caregiver', role: 'caregiver', pay_share: 0 },
    { id: 'cc-hung-hung', patient_id: 'hung', person_id: 'hung', relation: 'self', role: 'patient', pay_share: 0 },
    { id: 'cc-hung-minh', patient_id: 'hung', person_id: 'minh', relation: 'father-in-law', role: 'family_admin', pay_share: 100 },
    { id: 'cc-hung-tuan', patient_id: 'hung', person_id: 'tuan', relation: 'night caregiver', role: 'caregiver', pay_share: 0 },
  ].map((c) => ({ ...c, updated_at: ts }));

  const medications = [
    { id: 'med-amlo', patient_id: 'lan', name: 'Amlodipine', strength: '5mg', form: 'tablet', purpose: 'Blood pressure', instructions: '1 tablet after dinner', stock: 3, per_day: 1, pharmacy: 'Long Chau', pack_qty: 30, pack_price_vnd: 85000, prescriber: 'Dr. Phuc, Cho Ray Cardiology', active: 1 },
    { id: 'med-metf', patient_id: 'lan', name: 'Metformin', strength: '500mg', form: 'tablet', purpose: 'Blood sugar', instructions: '1 tablet with breakfast and dinner', stock: 41, per_day: 2, pharmacy: 'Long Chau', pack_qty: 60, pack_price_vnd: 62000, prescriber: 'Dr. Phuc, Cho Ray Cardiology', active: 1 },
    { id: 'med-ator', patient_id: 'lan', name: 'Atorvastatin', strength: '10mg', form: 'tablet', purpose: 'Cholesterol', instructions: '1 tablet before sleep', stock: 18, per_day: 1, pharmacy: 'Pharmacity', pack_qty: 30, pack_price_vnd: 120000, prescriber: 'Dr. Phuc, Cho Ray Cardiology', active: 1 },
    { id: 'med-done', patient_id: 'hung', name: 'Donepezil', strength: '5mg', form: 'tablet', purpose: 'Memory (dementia)', instructions: '1 tablet at night', stock: 20, per_day: 1, pharmacy: 'Long Chau', pack_qty: 28, pack_price_vnd: 210000, prescriber: 'Dr. Khoa, Neurology', active: 1 },
  ].map((m) => ({ ...m, updated_at: ts }));

  const med_schedules = [
    { id: 'ms-metf-am', medication_id: 'med-metf', patient_id: 'lan', time: '08:00', dose: '1 tab', with_food: 'With breakfast' },
    { id: 'ms-metf-pm', medication_id: 'med-metf', patient_id: 'lan', time: '18:00', dose: '1 tab', with_food: 'With dinner' },
    { id: 'ms-amlo', medication_id: 'med-amlo', patient_id: 'lan', time: '19:00', dose: '1 tab', with_food: 'After dinner' },
    { id: 'ms-ator', medication_id: 'med-ator', patient_id: 'lan', time: '21:00', dose: '1 tab', with_food: 'Before sleep' },
    { id: 'ms-done', medication_id: 'med-done', patient_id: 'hung', time: '20:00', dose: '1 tab', with_food: 'After dinner' },
  ].map((m) => ({ ...m, updated_at: ts }));

  // Dose logs: last 14 days + today.
  const dose_logs = [];
  for (let d = -14; d <= 0; d++) {
    med_schedules.forEach((s, si) => {
      const due = at(d, s.time);
      let status = 'taken';
      if (d === 0) status = mins(s.time) + 30 <= vnNowMinutes ? 'taken' : 'pending';
      else if ((Math.abs(d) * 7 + si * 3) % 19 === 0) status = 'missed';
      const by = status !== 'taken' ? null : mins(s.time) >= 540 && mins(s.time) <= 780 ? 'minh-anh' : s.patient_id;
      dose_logs.push({
        id: `dl-${s.id}-${vnDate(now, d)}`,
        patient_id: s.patient_id,
        medication_id: s.medication_id,
        schedule_id: s.id,
        due_at: due,
        status,
        taken_at: status === 'taken' ? new Date(new Date(due).getTime() + pick(2, 25) * 60000).toISOString() : null,
        recorded_by: by,
        updated_at: due,
      });
    });
  }

  // Vitals: 30 days for Mrs. Lan, 14 for Mr. Hung.
  const vitals = [];
  const addV = (patient, kind, d, t, v1, v2, unit, by) =>
    vitals.push({ id: `v-${patient}-${kind}-${vnDate(now, d)}-${t.replace(':', '')}`, patient_id: patient, kind, value1: v1, value2: v2, unit, measured_at: at(d, t), recorded_by: by, source: by === 'device' ? 'device' : 'manual', updated_at: at(d, t) });
  for (let d = -29; d <= 0; d++) {
    if (d === 0 && vnNowMinutes < mins('09:15')) break;
    const by = d % 7 === -6 || d % 7 === 0 ? 'minh-anh' : 'device';
    const spike = d === -4;
    addV('lan', 'bp', d, '09:15', spike ? 142 : pick(116, 129), spike ? 90 : pick(73, 81), 'mmHg', by);
    addV('lan', 'sugar', d, '07:30', d === -9 ? 134 : pick(96, 114), null, 'mg/dL', 'device');
    addV('lan', 'spo2', d, '09:15', pick(96, 99), null, '%', 'device');
    addV('lan', 'pulse', d, '09:15', pick(67, 78), null, 'bpm', 'device');
    if (d % 7 === 0) addV('lan', 'weight', d, '07:00', 54 + Math.round(r() * 6) / 10, null, 'kg', 'minh-anh');
  }
  for (let d = -13; d <= 0; d++) {
    if (d === 0 && vnNowMinutes < mins('21:00')) break;
    addV('hung', 'bp', d, '21:00', pick(124, 138), pick(78, 88), 'mmHg', 'tuan');
    addV('hung', 'pulse', d, '21:00', pick(64, 74), null, 'bpm', 'tuan');
  }

  // Visits: Minh Anh on weekdays 09:00–13:00 for Mrs. Lan; Tuan overnight for Mr. Hung.
  const visits = [];
  const visit_tasks = [];
  const notes = [];
  const taskTemplate = [
    ['Confirm morning Metformin 500mg', '09:05'],
    ['Log morning blood pressure & SpO₂', '09:15'],
    ['Gentle knee mobility exercises (15m)', '10:00'],
    ['Escort to the market walk / light errands', '10:45'],
    ['Prepare low-salt soft lunch', '12:00'],
    ['Handover note to family', '12:50'],
  ];
  const moods = ['great', 'good', 'good', 'great', 'okay'];
  const summaries = [
    'Calm morning, full lunch eaten, 15-minute walk with the walker.',
    'Knee a little stiff, did seated stretches instead of the walk. Good appetite.',
    'Watched the news together, both doses on time, BP normal.',
    'Cheerful, talked about Minh’s visit on Sunday. Lunch: rice porridge with fish.',
  ];
  for (let d = -13; d <= 7; d++) {
    const dow = new Date(at(d, '12:00')).getUTCDay();
    if (dow === 0) continue;
    const id = `visit-lan-${vnDate(now, d)}`;
    const start = at(d, '09:00');
    const end = at(d, '13:00');
    let status = 'completed';
    if (d === 0) status = vnNowMinutes < mins('09:00') ? 'scheduled' : vnNowMinutes < mins('13:00') ? 'in_progress' : 'completed';
    if (d > 0) status = 'scheduled';
    const done = status === 'completed';
    visits.push({
      id,
      patient_id: 'lan',
      caregiver_id: 'minh-anh',
      booking_id: null,
      start_at: start,
      end_at: end,
      status,
      check_in_at: status === 'scheduled' ? null : at(d, '09:02'),
      check_out_at: done ? at(d, '13:04') : null,
      mood: done ? moods[Math.abs(d) % moods.length] : null,
      summary: done ? summaries[Math.abs(d) % summaries.length] : null,
      rating: done && d < 0 ? 5 : null,
      tip_vnd: done && d % 5 === 0 ? 50000 : 0,
      price_vnd: 560000,
      updated_at: status === 'scheduled' ? ts : at(d, done ? '13:04' : '09:02'),
    });
    if (d >= -1 && d <= 0) {
      taskTemplate.forEach(([label, time], i) => {
        const isDone = done || (status === 'in_progress' && i < 2);
        visit_tasks.push({ id: `${id}-t${i + 1}`, visit_id: id, patient_id: 'lan', label, due_time: time, done_at: isDone ? at(d, time) : null, done_by: isDone ? 'minh-anh' : null, updated_at: isDone ? at(d, time) : start });
      });
    }
    if (done) notes.push({ id: `note-${id}`, patient_id: 'lan', visit_id: id, author_id: 'minh-anh', body: summaries[Math.abs(d) % summaries.length], lang: 'en', created_at: at(d, '12:55'), updated_at: at(d, '12:55') });
  }
  for (let d = -6; d <= 0; d++) {
    visits.push({ id: `visit-hung-${vnDate(now, d)}`, patient_id: 'hung', caregiver_id: 'tuan', booking_id: null, start_at: at(d, '20:00'), end_at: at(d + 1, '06:00'), status: d === 0 ? 'scheduled' : 'completed', check_in_at: d === 0 ? null : at(d, '19:56'), check_out_at: d === 0 ? null : at(d + 1, '06:02'), mood: d === 0 ? null : 'good', summary: d === 0 ? null : 'Slept through, 2 hydration checks, no wandering.', rating: d === 0 ? null : 5, tip_vnd: 0, price_vnd: 920000, updated_at: ts });
  }

  const appointments = [
    { id: 'appt-lan-cardio', patient_id: 'lan', kind: 'clinic', clinician: 'Dr. Le Van Phuc', specialty: 'Cardiology', place: 'Cho Ray Hospital, 201B Nguyen Chi Thanh, District 5', start_at: at(2, '10:30'), duration_min: 45, status: 'confirmed', escort_id: 'minh-anh', prep: JSON.stringify(['Bring BP log and current pill boxes', 'Light breakfast, take morning Metformin', 'BHYT insurance card']), updated_at: ts },
    { id: 'appt-lan-physio', patient_id: 'lan', kind: 'home', clinician: 'Physio Nguyen Bao', specialty: 'Physiotherapy', place: 'Home visit', start_at: at(5, '15:00'), duration_min: 60, status: 'confirmed', escort_id: null, prep: JSON.stringify(['Comfortable clothes', 'Clear space in the living room']), updated_at: ts },
    { id: 'appt-hung-neuro', patient_id: 'hung', kind: 'video', clinician: 'Dr. Tran Khoa', specialty: 'Neurology', place: 'Video call', start_at: at(4, '16:00'), duration_min: 30, status: 'confirmed', escort_id: null, prep: JSON.stringify(['Note any night wandering this week']), updated_at: ts },
  ];

  // Money: weekly visit invoices, pharmacy orders, top-ups.
  const payments = [];
  const payment_splits = [];
  const addPay = (id, d, amount, purpose, category, method, ref_type, ref_id, patient = 'lan') => {
    payments.push({ id, patient_id: patient, payer_id: 'minh', amount_vnd: amount, method, purpose, category, ref_type, ref_id, status: 'paid', created_at: at(d, '18:00'), updated_at: at(d, '18:00') });
    const shares = care_circle.filter((c) => c.patient_id === patient && c.pay_share > 0);
    shares.forEach((c) => payment_splits.push({ id: `${id}-${c.person_id}`, payment_id: id, patient_id: patient, person_id: c.person_id, share_pct: c.pay_share, amount_vnd: Math.round((amount * c.pay_share) / 100), updated_at: at(d, '18:00') }));
  };
  for (let w = 0; w < 8; w++) addPay(`pay-visits-w${w}`, -7 * w - 1, 6 * 560000 - (w % 3) * 560000, 'Weekly care visits (Minh Anh)', 'Caregiving', 'MoMo', 'visits', null);
  addPay('pay-pharm-1', -12, 147000, 'Long Chau: Metformin + Amlodipine', 'Medicine', 'VCB card', 'order', null);
  addPay('pay-pharm-2', -40, 205000, 'Pharmacity: Atorvastatin + Metformin', 'Medicine', 'MoMo', 'order', null);
  addPay('pay-clinic-1', -20, 350000, 'Cho Ray cardiology check-up', 'Clinic', 'VCB card', 'appointment', null);
  addPay('pay-physio-1', -16, 400000, 'Home physiotherapy session', 'Therapy', 'MoMo', 'appointment', null);
  for (let w = 0; w < 4; w++) addPay(`pay-hung-w${w}`, -7 * w - 2, 3 * 920000, 'Overnight care (Tuan)', 'Caregiving', 'MoMo', 'visits', null, 'hung');

  const wallet_topups = [
    { id: 'top-1', patient_id: 'lan', person_id: 'minh', amount_vnd: 12000000, method: 'VCB transfer', created_at: at(-45, '09:00'), updated_at: at(-45, '09:00') },
    { id: 'top-2', patient_id: 'lan', person_id: 'trang', amount_vnd: 8000000, method: 'MoMo', created_at: at(-44, '09:00'), updated_at: at(-44, '09:00') },
    { id: 'top-3', patient_id: 'lan', person_id: 'minh', amount_vnd: 10000000, method: 'VCB transfer', created_at: at(-14, '09:00'), updated_at: at(-14, '09:00') },
    { id: 'top-4', patient_id: 'lan', person_id: 'trang', amount_vnd: 6000000, method: 'MoMo', created_at: at(-13, '09:00'), updated_at: at(-13, '09:00') },
    { id: 'top-5', patient_id: 'hung', person_id: 'minh', amount_vnd: 12000000, method: 'VCB transfer', created_at: at(-30, '09:00'), updated_at: at(-30, '09:00') },
  ];

  const documents = [
    { id: 'doc-rx-cardio', patient_id: 'lan', title: 'Cho Ray cardiology prescription', category: 'Prescriptions', uploaded_by: 'minh', created_at: at(-20, '15:00'), fields: JSON.stringify({ doctor: 'Dr. Le Van Phuc' }), updated_at: at(-20, '15:00') },
    { id: 'doc-lab-hba1c', patient_id: 'lan', title: 'HbA1c & lipid panel', category: 'Labs', uploaded_by: 'minh', created_at: at(-20, '16:00'), fields: JSON.stringify({ hba1c: '6.8%', ldl: '2.9 mmol/L' }), updated_at: at(-20, '16:00') },
    { id: 'doc-discharge', patient_id: 'lan', title: 'Hospital discharge summary', category: 'Discharge', uploaded_by: 'trang', created_at: at(-60, '11:00'), fields: JSON.stringify({ hospital: 'Cho Ray' }), updated_at: at(-60, '11:00') },
    { id: 'doc-bhyt', patient_id: 'lan', title: 'BHYT health insurance card', category: 'Insurance', uploaded_by: 'minh', created_at: at(-90, '10:00'), fields: JSON.stringify({ valid_to: '2027-12-31' }), updated_at: at(-90, '10:00') },
  ];

  const messages = [
    { id: 'msg-1', patient_id: 'lan', from_id: 'minh', kind: 'voice', body: 'Mom, we’re visiting this Sunday with the kids!', created_at: at(-1, '20:10'), updated_at: at(-1, '20:10') },
    { id: 'msg-2', patient_id: 'lan', from_id: 'mai', kind: 'voice', body: 'I bought your favorite lotus tea for Sunday.', created_at: at(-1, '20:30'), updated_at: at(-1, '20:30') },
    { id: 'msg-3', patient_id: 'lan', from_id: 'minh-anh', kind: 'text', body: 'Bà Lan ăn trưa ngon miệng, đi bộ 15 phút.', created_at: at(-1, '12:58'), updated_at: at(-1, '12:58') },
  ];

  const alerts = [
    { id: 'alert-bp-spike', patient_id: 'lan', kind: 'vitals', severity: 'watch', body: 'BP 142/90 mmHg is above target (<130/80).', created_by: 'device', created_at: at(-4, '09:15'), ack_by: 'minh', ack_at: at(-4, '09:40'), updated_at: at(-4, '09:40') },
  ];

  const ordersT = [
    { id: 'ord-1', patient_id: 'lan', medication_id: 'med-metf', qty: 60, price_vnd: 62000, pharmacy: 'Long Chau', status: 'delivered', eta: null, created_by: 'minh', created_at: at(-12, '17:00'), updated_at: at(-12, '18:10') },
  ];

  return {
    people,
    patients,
    caregivers,
    care_circle,
    medications,
    med_schedules,
    dose_logs,
    vitals,
    visits,
    visit_tasks,
    bookings: [],
    appointments,
    orders: ordersT,
    payments,
    payment_splits,
    wallet_topups,
    documents,
    messages,
    alerts,
    notes,
  };
}
