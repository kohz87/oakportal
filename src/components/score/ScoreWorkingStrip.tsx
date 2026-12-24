import { useId } from "react";
import { SCORE_TRIGGER_LABELS } from "@/lib/score/trigger-kinds";
import type { ScoreJobView } from "@/lib/score/score-job-view";
import { scoreWorkText } from "@/lib/score/score-work-text";

export interface ScoreWorkingStripProps {
  jobs: readonly ScoreJobView[];
}

// "With Score": this record's jobs that have not ended, each with where it is up to. Renders nothing when there are none.
export function ScoreWorkingStrip({ jobs }: ScoreWorkingStripProps) {
  const headingId = useId();
  const open = jobs.filter((job) => job.state !== "ended");
  if (open.length === 0) return null;
  return (
    <div className="score-strip" role="group" aria-labelledby={headingId}>
      <span className="smk">S</span>
      <span id={headingId} className="s">With Score</span>
      {open.map((job) => (
        <span key={job.id} className="s">
          {job.kind === "ASK_SCORE" ? (job.question ?? "A question") : SCORE_TRIGGER_LABELS[job.kind]}
          {" · "}
          {scoreWorkText(job.state, job.createdAt)}
        </span>
      ))}
    </div>
  );
}
