import { useId } from "react";
import { SCORE_TRIGGER_LABELS } from "@/lib/score/trigger-kinds";
import type { ScoreJobView } from "@/lib/score/score-job-view";

export interface ScoreWorkingStripProps {
  jobs: readonly ScoreJobView[];
}

// "Score is working on": the latest jobs for this record. Renders nothing when there are none.
export function ScoreWorkingStrip({ jobs }: ScoreWorkingStripProps) {
  const headingId = useId();
  if (jobs.length === 0) return null;
  return (
    <div className="score-strip" role="group" aria-labelledby={headingId}>
      <span className="smk">S</span>
      <span id={headingId} className="s">Score is working on</span>
      {jobs.map((job) => (
        <span key={job.id} className="s">
          {job.kind === "ASK_SCORE" ? (job.question ?? "A question") : SCORE_TRIGGER_LABELS[job.kind]}
          {" · "}
          {job.status === "QUEUED" ? "Waiting in Score" : "Started"}
        </span>
      ))}
    </div>
  );
}
