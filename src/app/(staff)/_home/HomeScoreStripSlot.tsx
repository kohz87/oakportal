import { Suspense } from "react";
import type { ScoreJobView } from "@/lib/score/score-job-view";
import { HomeScoreStrip } from "./HomeScoreStrip";
import { HomeScoreStripJobs } from "./HomeScoreStripJobs";

// The "With Score" strip on Home. Asking Score can take a moment, so the rest of Home never waits for it.
export function HomeScoreStripSlot({ jobs }: { jobs: readonly ScoreJobView[] }) {
  if (jobs.length === 0) return <HomeScoreStrip jobs={jobs} />;
  return (
    <Suspense fallback={<HomeScoreStrip jobs={[]} checking />}>
      <HomeScoreStripJobs jobs={jobs} />
    </Suspense>
  );
}
