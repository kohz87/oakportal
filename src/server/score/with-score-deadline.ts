import { ScoreCallError } from "./score-call-error";

// Waits for a call to Score for at most ms, so a send that never answers (a stuck lookup, a dead connection) ends in a
// clear failure instead of hanging. The call itself is not cancelled; its late result is ignored.
export async function withScoreDeadline<T>(call: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new ScoreCallError("Score did not answer in time.", "timeout")), ms);
  });
  call.catch(() => undefined);
  try {
    return await Promise.race([call, late]);
  } finally {
    clearTimeout(timer);
  }
}
