import { Suspense } from "react";
import { ScoreWorkingJobs } from "./ScoreWorkingJobs";

export interface ScoreWorkingSlotProps {
  resource: "companies" | "deadlines" | "esigning" | "intake" | "tasks";
  resourceId?: string;
  /** What else of the page can change while the record stays: its filters, tab or page, as text. */
  view?: string;
}

// The "With Score" strip for a record page. It asks Score how its jobs stand, so it comes in by itself: the page never waits for it.
// Its key is the record and the view of it: with the same key, React would keep the old screen until Score has answered.
export function ScoreWorkingSlot({ resource, resourceId, view }: ScoreWorkingSlotProps) {
  return (
    <Suspense key={[resource, resourceId, view].join(":")} fallback={null}>
      <ScoreWorkingJobs resource={resource} resourceId={resourceId} />
    </Suspense>
  );
}
