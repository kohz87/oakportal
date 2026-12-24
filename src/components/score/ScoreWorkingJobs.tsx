import { requireCtx } from "@/lib/auth/require-ctx";
import { listScoreJobs } from "@/server/score/list-score-jobs";
import { loadOpenScoreJobs } from "@/server/score/load-open-score-jobs";
import type { ScoreWorkingSlotProps } from "./ScoreWorkingSlot";
import { ScoreWorkingStrip } from "./ScoreWorkingStrip";

// Reads the record's jobs and asks Score how they stand. A failed read shows nothing rather than breaking the page.
export async function ScoreWorkingJobs({ resource, resourceId }: Omit<ScoreWorkingSlotProps, "view">) {
  const ctx = await requireCtx();
  try {
    const jobs = await listScoreJobs(ctx, { resource, resourceId });
    return <ScoreWorkingStrip jobs={await loadOpenScoreJobs(ctx, jobs, new Date())} />;
  } catch {
    return null;
  }
}
