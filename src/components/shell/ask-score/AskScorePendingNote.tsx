import { Button, ButtonLink } from "@/components/ui";
import type { AskScoreStatus } from "./ask-score-status";

export interface AskScorePendingNoteProps {
  status: AskScoreStatus;
  scoreUrl: string | null;
  /** Sends the question again; shown on a question that did not reach Score. */
  onRetry?: () => void;
}

// Score's side of the conversation while a question is unanswered: a status line, with moving dots while Score may still
// answer. Screen readers get the status from the turn's live region (AskScoreMessages), which stays in place and changes
// text, so this visible copy is hidden from them to avoid hearing it twice.
export function AskScorePendingNote({ status, scoreUrl, onRetry }: AskScorePendingNoteProps) {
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
        {status.kind === "failed" && status.reason ? <p className="s">{status.reason}</p> : null}
        {status.kind === "failed" && onRetry ? (
          <Button type="button" variant="primary" size="sm" onClick={onRetry}>
            Retry
          </Button>
        ) : null}
        {(status.kind === "stale" || status.kind === "waiting") && scoreUrl ? (
          <ButtonLink href={scoreUrl} variant="ghost" size="sm">
            Open Score
          </ButtonLink>
        ) : null}
      </div>
    </div>
  );
}
