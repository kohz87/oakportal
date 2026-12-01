import { readAskScoreDelivery, type AskScoreDelivery } from "./read-ask-score-delivery";

export interface AskScoreSendMarks {
  delivery: AskScoreDelivery | null;
  /** When the latest send started; kept after Score has taken the question, so a Retry of an old question counts as new. */
  sendingAt: Date | null;
  /** A short plain-English reason, kept when the send failed. */
  reason: string | null;
}

// The send marks in the pageContext of a question's row: where it is, when its latest send started and why it failed.
export function readAskScoreSendMarks(pageContext: unknown): AskScoreSendMarks {
  if (typeof pageContext !== "object" || pageContext === null || Array.isArray(pageContext)) {
    return { delivery: null, sendingAt: null, reason: null };
  }
  const fields = pageContext as Record<string, unknown>;
  const delivery = readAskScoreDelivery(pageContext);
  const at = typeof fields.sendingAt === "string" ? new Date(fields.sendingAt) : null;
  const reason = typeof fields.reason === "string" && fields.reason !== "" ? fields.reason.slice(0, 200) : null;
  return { delivery, sendingAt: at && !Number.isNaN(at.getTime()) ? at : null, reason: delivery === "failed" ? reason : null };
}
