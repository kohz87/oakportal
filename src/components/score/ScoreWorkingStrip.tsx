import { SCORE_TRIGGER_LABELS } from "@/lib/score/trigger-kinds";
import type { ScoreJobView } from "@/lib/score/score-job-view";

export interface ScoreWorkingStripProps {
  jobs: readonly ScoreJobView[];
}

// "Score is working on": the latest jobs for this record. Renders nothing when there are none.
export function ScoreWorkingStrip({ jobs }: ScoreWorkingStripProps) {
  if (jobs.length === 0) return null;
  return (
    <div className="score-strip" aria-label="Score is working on">
      <span className="smk">S</span>
      <span className="s">Score is working on</span>
      {jobs.map((job) => (
        <span key={job.id} className="s">
          {job.kind === "ASK_SCORE" ? (job.question ?? "A question") : SCORE_TRIGGER_LABELS[job.kind]}
          {" · "}
          {job.status === "QUEUED" ? "waiting in Score" : job.jobId ? "job " + job.jobId : "started"}
        </span>
      ))}
    </div>
  );
}
