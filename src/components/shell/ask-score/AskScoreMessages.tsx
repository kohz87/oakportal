import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
import { AskScoreAnswer } from "./AskScoreAnswer";
import { AskScorePendingNote } from "./AskScorePendingNote";
import { askScoreStatus } from "./ask-score-status";

export interface AskScoreMessagesProps {
  turns: readonly AskScoreTurn[];
  scoreUrl: string | null;
  /** Server time for the stale check; the window passes one value so every row agrees. */
  now: Date;
  /** The window has stopped reloading (15 minutes watched, or five failed loads): open questions say "Still open in Score". */
  watchOver: boolean;
  /** Sends a question again that did not reach Score; the window keeps the text and the question's row. */
  onRetry?: (turn: AskScoreTurn) => void;
}

// The person's questions, each with Score's answer under it, or a status line while it is not answered yet. Each question
// has one polite live region that is never removed: its text goes from the status ("Thinking") to "Answered: <start of the question>", which says which one, so a screen
// reader announces the change. (A region that is added together with its text, or removed, is not reliably announced.)
export function AskScoreMessages({ turns, scoreUrl, now, watchOver, onRetry }: AskScoreMessagesProps) {
  return (
    <>
      {turns.map((turn, index) => {
        const status = turn.answer ? null : askScoreStatus(turns, index, now, watchOver);
        return (
          <div key={turn.id} className="ask-turn">
            <div className="cm me">{turn.question}</div>
            <span className="sr-only" role="status" aria-live="polite">
              {status ? status.text : "Answered: " + Array.from(turn.question).slice(0, 60).join("")}
            </span>
            {status ? <AskScorePendingNote status={status} scoreUrl={scoreUrl} onRetry={onRetry ? () => onRetry(turn) : undefined} /> : <AskScoreAnswer answer={turn.answer ?? ""} answeredAt={turn.answeredAt} />}
          </div>
        );
      })}
    </>
  );
}
