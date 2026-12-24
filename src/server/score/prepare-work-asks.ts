import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { askWorkState, SCORE_WORK_TIMEOUT_MS } from "@/lib/score/ask-work-state";
import type { ScoreWorkRef, ScoreWorkState } from "@/lib/score/score-work-state";
import { scoreWorkSlots } from "./call-slots";
import { nullAfter } from "./null-after";
import { readWorkTriggers } from "./read-work-triggers";
import { scoreWorkMemory } from "./score-work-memory";

export interface WorkAnswer {
  /** Null where Score did not say. */
  state: ScoreWorkState | null;
  /** True when Score was asked and nothing came of it. False when there was no one to ask or no time left. */
  silent: boolean;
}

// How one job after another stands in Score. All the questions of one load share 2 seconds from now, and at most 10 run at a time. Each is asked
// at the address and with the secret of its own kind's trigger, only while that is switched on, and never twice within 30 seconds. A job
// known to have ended stays ended, also once its trigger is off. It never throws, and nothing of it is stored or logged.
export function prepareWorkAsks(ctx: Ctx): (job: ScoreWorkRef) => Promise<WorkAnswer> {
  const until = Date.now() + SCORE_WORK_TIMEOUT_MS;
  return async (job) => {
    if (job.answered) return { state: "ended", silent: false };
    const workId = job.jobId ?? job.queueId;
    if (!workId || ctx.actor !== "person") return { state: null, silent: false };
    // One key for each job of Score, whichever record links to it.
    const key = [ctx.workspaceId, job.kind, workId].join(" ");
    if (scoreWorkMemory.hasEnded(key)) return { state: "ended", silent: false };
    try {
      const trigger = (await readWorkTriggers(ctx)).get(job.kind);
      if (!trigger || until <= Date.now()) return { state: null, silent: false };
      const recall = () => scoreWorkMemory.recall(key, async () => {
        if (!(await scoreWorkSlots.take(until))) return undefined;
        try {
          const timeoutMs = until - Date.now();
          if (timeoutMs <= 0) return undefined;
          return await askWorkState({ triggerUrl: trigger.triggerUrl, secret: decryptText(trigger.secretEncrypted), workId, timeoutMs });
        } finally {
          scoreWorkSlots.release();
        }
      });
      let state = await nullAfter(recall(), until - Date.now());
      // It shared the question of another page, whose time ran out before Score was asked: while there is time left here, it asks itself.
      if (state === undefined && until > Date.now()) state = await nullAfter(recall(), until - Date.now());
      return { state: state ?? null, silent: state === null };
    } catch {
      // The job shows as sent, with nothing more said.
      return { state: null, silent: false };
    }
  };
}
