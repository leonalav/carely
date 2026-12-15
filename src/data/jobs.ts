// Caregiver job feed from the "Caregiver Jobs" Stitch screen.

export type Job = {
  id: string;
  icon: string;
  tag: string;
  tagTone: 'error' | 'primary' | 'secondary' | 'warning';
  match?: string;
  title: string;
  where: string;
  pay: number;
  rate: string;
  skills: string[];
  cta: string;
  km: number;
  filters: string[];
};

export const jobs: Job[] = [
  {
    id: 'hung',
    icon: 'priority_high',
    tag: 'Urgent +25%',
    tagTone: 'error',
    match: '98% match',
    title: 'Overnight Dementia Care • Mr. Hung',
    where: '2.1 km • District 1 • 20:00 – 06:00 (10h)',
    pay: 920000,
    rate: '92k/h net',
    skills: ['Dementia L2', 'Southern VN', 'Fall watch'],
    cta: 'Accept shift',
    km: 2.1,
    filters: ['urgent', 'overnight'],
  },
  {
    id: 'mai',
    icon: 'medical_services',
    tag: 'Post-hospital',
    tagTone: 'primary',
    match: '96% match',
    title: 'Stroke Rehab Care • Mrs. Mai',
    where: '1.4 km • District 3 • Today 14:00 – 18:00',
    pay: 680000,
    rate: '170k/h net',
    skills: ['Nursing L2', 'Mobility assist'],
    cta: 'Accept shift',
    km: 1.4,
    filters: ['near', 'post'],
  },
  {
    id: 'tuan',
    icon: 'repeat',
    tag: 'Recurring Mon–Fri',
    tagTone: 'secondary',
    title: 'Morning Companion • Mr. Tuan',
    where: '1.8 km • Phu Nhuan • 07:30 – 11:30',
    pay: 520000,
    rate: '2.6M/week',
    skills: ['Meal prep', 'Morning walk'],
    cta: 'Apply weekly',
    km: 1.8,
    filters: ['near', 'recurring'],
  },
  {
    id: 'binh',
    icon: 'schedule',
    tag: 'Starts in 45m',
    tagTone: 'warning',
    title: 'Evening Meds & Vitals • Mr. Binh',
    where: '0.9 km • District 3 • 18:30 – 20:30 (2h)',
    pay: 310000,
    rate: '155k/h net',
    skills: ['Quick 2h', 'Insulin check'],
    cta: 'Accept shift',
    km: 0.9,
    filters: ['near'],
  },
  {
    id: 'lan',
    icon: 'local_hospital',
    tag: 'Clinic escort',
    tagTone: 'primary',
    title: 'Cho Ray Clinic Escort • Mrs. Lan',
    where: '2.6 km • District 5 • Tomorrow 08:00 – 11:00',
    pay: 450000,
    rate: '150k/h net',
    skills: ['Wheelchair', 'Preferred elder'],
    cta: 'Accept shift',
    km: 2.6,
    filters: [],
  },
  {
    id: 'cuc',
    icon: 'trending_up',
    tag: 'Weekend +15%',
    tagTone: 'warning',
    title: 'Weekend Respite • Mrs. Cuc',
    where: '3.2 km • Binh Thanh • Sat 09:00 – 15:00',
    pay: 780000,
    rate: '130k/h net',
    skills: ['Diabetes diet', '6h respite'],
    cta: 'Accept shift',
    km: 3.2,
    filters: [],
  },
];
