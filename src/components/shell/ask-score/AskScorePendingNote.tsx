import { ButtonLink } from "@/components/ui";
import type { AskScoreStatus } from "./ask-score-status";

export interface AskScorePendingNoteProps {
  status: AskScoreStatus;
  scoreUrl: string | null;
}

// Score's side of the conversation while a question is unanswered: a status line, with moving dots while Score may still
// answer. Screen readers get the status from the turn's live region (AskScoreMessages), which stays in place and changes
// text, so this visible copy is hidden from them to avoid hearing it twice.
export function AskScorePendingNote({ status, scoreUrl }: AskScorePendingNoteProps) {
  return (
    <div className="cm s">
      <span className="smk sm">S</span>
      <div className="sa">
        <p className="ask-status" aria-hidden="true">
          <span>{status.text}</span>
          {status.animated ? (
            <span className="ask-dots">
              <i>.</i>
              <i>.</i>
              <i>.</i>
            </span>
          ) : null}
        </p>
        {status.kind === "stale" && scoreUrl ? (
          <ButtonLink href={scoreUrl} variant="ghost" size="sm">
            Open Score
          </ButtonLink>
        ) : null}
      </div>
    </div>
  );
}
