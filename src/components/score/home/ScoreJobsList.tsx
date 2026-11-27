import { SCORE_TRIGGER_LABELS } from "@/lib/score/trigger-kinds";
import type { ScoreJobView } from "@/lib/score/score-job-view";

// The home strip's jobs (mockup .jobs): a ring, the job in bold, and where it is up to. No heading of its own.
export function ScoreJobsList({ jobs }: { jobs: readonly ScoreJobView[] }) {
  return (
    <div className="jobs home-jobs">
      {jobs.map((job) => (
        <div key={job.id} className="job">
          <span className={"ring home-ring" + (job.status === "QUEUED" ? " queued" : "")} aria-hidden="true">
            <i />
          </span>
          <div className="home-job-text">
            <b>{job.kind === "ASK_SCORE" ? (job.question ?? "A question") : SCORE_TRIGGER_LABELS[job.kind]}</b>
            <span>{job.status === "QUEUED" ? "Waiting in Score" : job.jobId ? "Job " + job.jobId : "Started"}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
