import { askScoreSendFailed } from "./ask-score-send-failed";
import { readAskScoreSendMarks } from "./read-ask-score-send-state";

// Whether a saved question never reached Score, read from its row (the server's view, for Earlier questions, the downloads and
// the "Score is working on" strip). A row left "sending" by a restart counts once the send can no longer be running.
export function askScoreRowNotSent(row: { answer: string | null; pageContext: unknown; createdAt: Date }, now: Date): boolean {
  const marks = readAskScoreSendMarks(row.pageContext);
  return askScoreSendFailed({ answer: row.answer, delivery: marks.delivery, sendingAt: marks.sendingAt, createdAt: row.createdAt }, now);
}
