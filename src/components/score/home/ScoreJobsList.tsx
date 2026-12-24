import { SCORE_TRIGGER_LABELS } from "@/lib/score/trigger-kinds";
import type { ScoreJobView } from "@/lib/score/score-job-view";
import { scoreWorkText } from "@/lib/score/score-work-text";

// The home strip's jobs (mockup .jobs): a ring, filled only while Score says it is working, the job in bold, and where it is up to. No
// heading of its own.
export function ScoreJobsList({ jobs }: { jobs: readonly ScoreJobView[] }) {
  return (
    <div className="jobs home-jobs">
      {jobs.map((job) => (
        <div key={job.id} className="job">
          <span className={"ring home-ring" + (job.state === "working" ? "" : " queued")} aria-hidden="true">
            <i />
          </span>
          <div className="home-job-text">
            <b>{job.kind === "ASK_SCORE" ? (job.question ?? "A question") : SCORE_TRIGGER_LABELS[job.kind]}</b>
            <span>{scoreWorkText(job.state, job.createdAt)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
