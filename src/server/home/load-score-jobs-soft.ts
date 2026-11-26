import type { Ctx } from "@/lib/ctx/types";
import { listScoreJobs } from "@/server/score/list-score-jobs";
import type { ScoreJobView } from "@/lib/score/score-job-view";
import { SCORE_JOB_OPEN_HOURS } from "./score-work-types";

const HOUR_MS = 3_600_000;

// The "Score is working on" jobs for the Home strip: recent ones only. Agents and failed reads get none.
export async function loadScoreJobsSoft(ctx: Ctx, now: Date): Promise<ScoreJobView[]> {
  try {
    const jobs = await listScoreJobs(ctx);
    const since = now.getTime() - SCORE_JOB_OPEN_HOURS * HOUR_MS;
    return jobs.filter((job) => job.createdAt.getTime() >= since);
  } catch {
    return [];
  }
}
