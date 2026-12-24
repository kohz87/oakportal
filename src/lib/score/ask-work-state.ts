import { parseJsonObject } from "./parse-json-object";
import { scoreWorkPath } from "./score-work-path";
import { SCORE_WORK_STATES, type ScoreWorkState } from "./score-work-state";
import { signedScoreCall } from "./signed-score-call";

export const SCORE_WORK_TIMEOUT_MS = 2_000;

export interface AskWorkStateInput {
  triggerUrl: string;
  /** The decrypted Score secret of that trigger. */
  secret: string;
  /** The job id, or the queue id while the call has no job yet. */
  workId: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  webhookId?: string;
  timestamp?: number;
}

// Asks Score how one job stands (docs/CONTRACTS.md section 8f): a GET signed with the trigger's secret over its request line. Null for
// anything but a plain answer: an older Score's 404, no answer within 2 seconds in all, a refused address, wrong JSON, another word.
export async function askWorkState({ triggerUrl, workId, timeoutMs = SCORE_WORK_TIMEOUT_MS, ...rest }: AskWorkStateInput): Promise<ScoreWorkState | null> {
  const path = scoreWorkPath(triggerUrl, workId);
  if (!path) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const until = Date.now() + timeoutMs;
  // A lookup that hangs cannot be stopped, so the answer does not wait for it; "until" keeps the call from going out afterwards.
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), timeoutMs);
  });
  const call = signedScoreCall({ ...rest, url: new URL(triggerUrl).origin + path, method: "GET", signedText: "GET " + path, timeoutMs, until }).catch(() => null);
  try {
    const result = await Promise.race([call, late]);
    if (!result?.ok || result.status !== 200) return null;
    const state = parseJsonObject(result.bodyText)?.state;
    return SCORE_WORK_STATES.find((known) => known === state) ?? null;
  } finally {
    clearTimeout(timer);
  }
}
