import type { AskScoreHistoryStatus } from "./ask-score-history-status";

// The words for a question's state, as shown to people (the page pill and the downloads).
export const ASK_SCORE_STATUS_LABELS: Record<AskScoreHistoryStatus, string> = {
  answered: "Answered",
  sent: "Sent to Score",
  "not sent": "Not sent",
  queued: "Waiting its turn",
  working: "Working on it",
  waiting: "Waiting for a person in Score",
  ended: "Finished",
};
