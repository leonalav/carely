// Demo data taken from the Stitch screens. Replace with real API data later.

export const photos = {
  lan: require('@/assets/images/people/lan.jpg'),
  minhAnh: require('@/assets/images/people/minh-anh.jpg'),
  huong: require('@/assets/images/people/huong.jpg'),
  tuan: require('@/assets/images/people/tuan.jpg'),
  minh: require('@/assets/images/people/minh.jpg'),
  familyTet: require('@/assets/images/people/family-tet.jpg'),
};

export type Elder = {
  id: string;
  name: string;
  shortName: string;
  meta: string;
  care: string;
  photo?: number;
  vitals: { bp: string; sugar: string; spo2: string; pulse: string };
};

export const elders: Elder[] = [
  {
    id: 'lan',
    name: 'Mrs. Nguyen Thi Lan (76)',
    shortName: 'Mrs. Lan (76)',
    meta: 'District 3, HCMC',
    care: 'Post-hospital care',
    photo: photos.lan,
    vitals: { bp: '124/78', sugar: '108', spo2: '98%', pulse: '72 bpm' },
  },
  {
    id: 'hung',
    name: 'Mr. Nguyen Van Hung (79)',
    shortName: 'Mr. Hung (79)',
    meta: 'District 1, HCMC',
    care: 'Dementia care',
    vitals: { bp: '132/84', sugar: '118', spo2: '97%', pulse: '76 bpm' },
  },
];

export type Caregiver = {
  id: string;
  name: string;
  photo: number;
  match: string;
  preferred?: boolean;
  distance: string;
  rating: string;
  summary: string;
  specialties: string;
  rate: number; // VND per hour
};

export const caregivers: Caregiver[] = [
  {
    id: 'minh-anh',
    name: 'Tran Minh Anh',
    photo: photos.minhAnh,
    match: '98%',
    preferred: true,
    distance: '18m away',
    rating: '4.94 (128)',
    summary: 'Nursing L2 • eKYC verified',
    specialties: 'Post-hospital recovery, Southern Vietnamese, vitals monitoring.',
    rate: 140_000,
  },
  {
    id: 'huong',
    name: 'Le Thu Huong',
    photo: photos.huong,
    match: '94%',
    distance: '24m away',
    rating: '4.89 (84)',
    summary: 'Dementia & Meals',
    specialties: 'Low-salt soft meals, dementia care, background-checked.',
    rate: 130_000,
  },
  {
    id: 'tuan',
    name: 'Pham Quoc Tuan',
    photo: photos.tuan,
    match: '91%',
    distance: '28m away',
    rating: '4.85 (62)',
    summary: 'Physio & Escort',
    specialties: 'Mobility rehab, hospital escort, background-checked.',
    rate: 145_000,
  },
];

/** 560000 → "560,000₫" */
export function vnd(amount: number) {
  return `${amount.toLocaleString('en-US')}₫`;
}

export const SUPPORT_LINE = '1900 6868';
export const DISCLAIMER = 'Information, not a diagnosis. Emergency: SOS or call 115.';
