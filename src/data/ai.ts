// Canned Carely AI answers for the demo. Swap `replyTo` for a real model call later.

export function replyTo(text: string): string {
  const t = text.toLowerCase();
  if (/(bp|blood pressure|huyết áp|vitals|trend)/.test(t)) {
    return 'Mrs. Lan’s 7-day blood pressure averages 122/78 mmHg, within her target range. Sugar averages 105 mg/dL fasting.';
  }
  if (/(refill|order|amlodipine|thuốc|med)/.test(t)) {
    return 'She has 3 Amlodipine 5mg tablets left. A 30-tab refill from Long Chau costs 85,000₫ and arrives in about 45 minutes.';
  }
  if (/(book|minh anh|caregiver|shift)/.test(t)) {
    return 'Minh Anh is free tomorrow 09:00–13:00. A 4h half-day visit is 560,000₫, split 60/40 with Trang.';
  }
  if (/(visit|yesterday|report)/.test(t)) {
    return 'Yesterday’s visit: mood great, full lunch eaten, 15-minute walk with her walker, both doses taken on time.';
  }
  return 'I checked Mrs. Lan’s care plan and recent logs. Everything looks steady today. Would you like a vitals summary, a refill, or a booking?';
}
