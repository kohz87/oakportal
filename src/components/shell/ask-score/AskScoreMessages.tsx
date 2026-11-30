import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
import { AskScoreAnswer } from "./AskScoreAnswer";
import { AskScoreAskedNote } from "./AskScoreAskedNote";

export interface AskScoreMessagesProps {
  turns: readonly AskScoreTurn[];
  scoreUrl: string | null;
}

// The person's questions, each with Score's answer under it, or Score's note while it is not answered yet.
export function AskScoreMessages({ turns, scoreUrl }: AskScoreMessagesProps) {
  return (
    <>
      {turns.map((turn) => (
        <div key={turn.id} className="ask-turn">
          <div className="cm me">{turn.question}</div>
          {turn.answer ? <AskScoreAnswer answer={turn.answer} answeredAt={turn.answeredAt} /> : <AskScoreAskedNote scoreUrl={scoreUrl} />}
        </div>
      ))}
    </>
  );
}
