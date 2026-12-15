import { useCallback, useRef, useState } from 'react';

import { replyTo } from '@/data/ai';
import { askCarely, isAiConfigured } from '@/lib/ai';
import { speak } from '@/lib/speech';

export type Turn = { q: string; a: string | null; live: boolean };

const NO_SEED: { q: string; a: string }[] = [];

/**
 * A Carely AI conversation. Uses the configured AI endpoint when there is one,
 * otherwise the canned demo answers in data/ai.ts.
 */
export function useCarelyChat(
  persona: 'family' | 'elder' = 'family',
  seed: { q: string; a: string }[] = NO_SEED,
  fallback: (q: string) => string = replyTo,
) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const turnsRef = useRef<Turn[]>([]);

  const ask = useCallback(
    async (q: string, opts: { speakReply?: boolean } = {}) => {
      const live = isAiConfigured();
      const prior = turnsRef.current;
      const next = [...prior, { q, a: null, live }];
      turnsRef.current = next;
      setTurns(next);
      let a: string;
      if (live) {
        try {
          const history = [...seed, ...prior.filter((t) => t.a)].flatMap((t) => [
            { role: 'user' as const, content: t.q },
            { role: 'assistant' as const, content: t.a as string },
          ]);
          a = await askCarely([...history, { role: 'user', content: q }], persona);
        } catch (e) {
          a = persona === 'elder' ? 'Dạ, Carely đang mất kết nối. Bà thử lại sau nhé.' : `Sorry, I couldn’t reach Carely AI (${(e as Error).message}).`;
        }
      } else {
        a = fallback(q);
      }
      turnsRef.current = turnsRef.current.map((t, i) => (i === next.length - 1 ? { ...t, a } : t));
      setTurns(turnsRef.current);
      if (opts.speakReply) speak(a, { slow: persona === 'elder' });
      return a;
    },
    [persona, seed, fallback],
  );

  return { turns, ask };
}
