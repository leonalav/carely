import * as Speech from 'expo-speech';

const VI = /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i;

/** Guess the language from the text: Vietnamese if it has Vietnamese letters. */
export function langOf(text: string): 'vi' | 'en' {
  return VI.test(text) ? 'vi' : 'en';
}

/** Read text aloud with the phone's own voice (works offline, in Expo Go). */
export function speak(text: string, opts: { language?: 'vi' | 'en'; slow?: boolean; onDone?: () => void } = {}) {
  const clean = text.replace(/[“”"]/g, '').trim();
  if (!clean) return;
  const lang = opts.language ?? langOf(clean);
  Speech.stop();
  Speech.speak(clean, {
    language: lang === 'vi' ? 'vi-VN' : 'en-US',
    rate: opts.slow ? 0.85 : 0.95,
    onDone: opts.onDone,
    onStopped: opts.onDone,
    onError: opts.onDone,
  });
}

export function stopSpeaking() {
  Speech.stop();
}
