import { requireCtx } from "@/lib/auth/require-ctx";
import type { ScoreJobView } from "@/lib/score/score-job-view";
import { loadOpenScoreJobs } from "@/server/score/load-open-score-jobs";
import { HomeScoreStrip } from "./HomeScoreStrip";

// Asks Score how the jobs stand, then shows the ones that have not ended.
export async function HomeScoreStripJobs({ jobs }: { jobs: readonly ScoreJobView[] }) {
  return <HomeScoreStrip jobs={await loadOpenScoreJobs(await requireCtx(), jobs, new Date())} />;
}
