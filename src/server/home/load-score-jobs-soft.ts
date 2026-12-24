import type { Ctx } from "@/lib/ctx/types";
import { listScoreJobs } from "@/server/score/list-score-jobs";
import type { ScoreJobView } from "@/lib/score/score-job-view";

// The jobs the "With Score" strip on Home chooses from once Score is asked (loadOpenScoreJobs). Agents and failed reads get none.
export async function loadScoreJobsSoft(ctx: Ctx): Promise<ScoreJobView[]> {
  try {
    return await listScoreJobs(ctx, { openOnly: true });
  } catch {
    return [];
  }
}
