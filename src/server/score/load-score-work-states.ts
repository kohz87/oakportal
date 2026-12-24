import type { Ctx } from "@/lib/ctx/types";
import type { ScoreWorkRef, ScoreWorkState } from "@/lib/score/score-work-state";
import { prepareWorkAsks } from "./prepare-work-asks";

// How each of these jobs stands in Score now, by job link id; null where Score did not say. Give it only the jobs that are shown, and call
// it where the page does not wait (behind Suspense). It never throws.
export async function loadScoreWorkStates(ctx: Ctx, jobs: readonly ScoreWorkRef[]): Promise<Map<string, ScoreWorkState | null>> {
  const ask = prepareWorkAsks(ctx);
  return new Map(await Promise.all(jobs.map(async (job) => [job.id, (await ask(job)).state] as const)));
}
