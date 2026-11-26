import { requireCtx } from "@/lib/auth/require-ctx";
import { listScoreJobs } from "@/server/score/list-score-jobs";
import { ScoreWorkingStrip } from "./ScoreWorkingStrip";

export interface ScoreWorkingSlotProps {
  resource: "companies" | "deadlines" | "esigning" | "intake" | "tasks";
  resourceId?: string;
}

// The "Score is working on" strip for a record page. A failed read shows nothing rather than breaking the page.
export async function ScoreWorkingSlot({ resource, resourceId }: ScoreWorkingSlotProps) {
  const ctx = await requireCtx();
  try {
    return <ScoreWorkingStrip jobs={await listScoreJobs(ctx, { resource, resourceId })} />;
  } catch {
    return null;
  }
}
