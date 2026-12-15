import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { AiError, transcribe } from '@/lib/ai';
import { stopSpeaking } from '@/lib/speech';

export type VoiceStatus = 'idle' | 'recording' | 'transcribing' | 'denied' | 'error';

const options = { ...RecordingPresets.HIGH_QUALITY, numberOfChannels: 1, bitRate: 64000, isMeteringEnabled: true };

/** Metering is in dBFS (about -160 silent to 0 loud). Map it to 0..1. */
function levelOf(db: number | undefined) {
  if (db == null || !Number.isFinite(db)) return 0;
  return Math.min(1, Math.max(0, (db + 55) / 45));
}

/**
 * Record from the microphone and turn speech into text through the AI endpoint.
 * Asks for the microphone permission on first use. Stops by itself after a short
 * silence once the person has spoken (`autoStop`), or when `stop()` is called.
 */
export function useVoiceInput({
  language,
  autoStop = true,
  maxMs = 30000,
  onText,
}: {
  language?: 'vi' | 'en';
  autoStop?: boolean;
  maxMs?: number;
  onText?: (text: string) => void;
} = {}) {
  const recorder = useAudioRecorder(options);
  const rec = useAudioRecorderState(recorder, 100);
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const spoke = useRef(false);
  const quietSince = useRef<number | null>(null);
  const busy = useRef(false);
  const onTextRef = useRef(onText);
  useEffect(() => {
    onTextRef.current = onText;
  }, [onText]);

  const level = status === 'recording' ? levelOf(rec.metering) : 0;

  const start = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    setText('');
    try {
      stopSpeaking();
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setStatus('denied');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      spoke.current = false;
      quietSince.current = null;
      setStatus('recording');
    } catch (e) {
      setError((e as Error).message);
      setStatus('error');
    } finally {
      busy.current = false;
    }
  }, [recorder]);

  const finish = useCallback(
    async (keep: boolean) => {
      if (busy.current) return;
      busy.current = true;
      try {
        await recorder.stop();
        // Leave recording mode so replies play through the loudspeaker on iPhone.
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
        const uri = recorder.uri;
        if (!keep || !uri) {
          setStatus('idle');
          return;
        }
        setStatus('transcribing');
        const t = await transcribe(uri, {
          language,
          prompt: language === 'vi' ? 'Bà Lan, Minh Anh, Minh, thuốc huyết áp, Amlodipine.' : 'Carely, Mrs. Lan, Minh Anh, Amlodipine, Metformin.',
        });
        setText(t);
        setStatus('idle');
        if (t) onTextRef.current?.(t);
        else setError('I didn’t catch that. Please try again.');
      } catch (e) {
        setError(e instanceof AiError ? e.message : `Recording failed: ${(e as Error).message}`);
        setStatus('error');
      } finally {
        busy.current = false;
      }
    },
    [recorder, language],
  );

  const stop = useCallback(() => finish(true), [finish]);
  const cancel = useCallback(() => finish(false), [finish]);

  // Voice activity: stop after ~1.4s of quiet once speech was heard, or at maxMs.
  useEffect(() => {
    if (status !== 'recording') return;
    const id = setInterval(() => {
      const st = recorder.getStatus();
      const now = Date.now();
      if (levelOf(st.metering) > 0.35) {
        spoke.current = true;
        quietSince.current = null;
      } else if (spoke.current) {
        if (quietSince.current === null) quietSince.current = now;
        else if (autoStop && now - quietSince.current > 1400) stop();
      }
      if (st.durationMillis > maxMs) stop();
    }, 100);
    return () => clearInterval(id);
  }, [status, recorder, autoStop, maxMs, stop]);

  return { status, level, durationMs: rec.durationMillis, text, error, start, stop, cancel };
}
