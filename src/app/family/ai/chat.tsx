import { answerOffline } from '../../../../server/core/router';
import { AiConversation } from '@/components/ai-conversation';
import type { ChatTurn } from '@/lib/agent';
import { coreCtx, localDb } from '@/lib/store';

/** A past thread ("Amlodipine 5mg refill"), rebuilt from the current care data so its numbers are real. */
function seed(): ChatTurn[] {
  const q1 = 'How was Mrs. Lan’s blood pressure this week, and should I refill her Amlodipine?';
  const bp = answerOffline(localDb, coreCtx(), 'blood pressure this week');
  const refill = answerOffline(localDb, coreCtx(), 'refill amlodipine');
  return [
    { id: 's1', role: 'user', text: q1 },
    { id: 's2', role: 'assistant', text: `${bp.text} ${refill.text}`, artifacts: [...bp.artifacts, ...refill.artifacts], mode: 'offline' },
  ];
}

export default function CarelyChat() {
  return <AiConversation back title="Amlodipine 5mg refill" seed={seed} />;
}
