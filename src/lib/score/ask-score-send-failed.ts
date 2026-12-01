// A question marked "sending" this long ago is taken as not sent: the send ends within 30 s on the server, so a mark that is
// still there means the server stopped before it could record the result (a restart, a crash).
export const ASK_SCORE_SEND_STALE_MS = 60_000;

export interface AskScoreSendState {
  answer: string | null;
  delivery: "sending" | "failed" | null;
  /** When the current send started (set again by each Retry); older rows without it count from createdAt. */
  sendingAt: Date | string | null;
  createdAt: Date | string;
}

// Whether a question did not reach Score: marked failed, or marked "sending" for so long that the send cannot still be running.
// The age counts from the start of the latest send, not from when the question was first asked, so a Retry of an old question
// is "sending" again. An answer always wins, so a question Score has answered is never shown as not sent.
export function askScoreSendFailed(state: AskScoreSendState, now: Date): boolean {
  if (state.answer) return false;
  if (state.delivery === "failed") return true;
  if (state.delivery !== "sending") return false;
  return now.getTime() - new Date(state.sendingAt ?? state.createdAt).getTime() >= ASK_SCORE_SEND_STALE_MS;
}
