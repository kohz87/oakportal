import Link from "next/link";
import { ScoreJobsList } from "@/components/score/home/ScoreJobsList";
import type { ScoreJobView } from "@/lib/score/score-job-view";
import { HomeAskScoreButton } from "./HomeAskScoreButton";

export interface HomeScoreStripProps {
  jobs: readonly ScoreJobView[];
  // True while Score is being asked how the jobs stand.
  checking?: boolean;
}

// "With Score": the recent jobs that have not ended, or a quiet line when there are none. Shown while Score is connected.
export function HomeScoreStrip({ jobs, checking = false }: HomeScoreStripProps) {
  const open = jobs.filter((job) => job.state !== "ended");
  return (
    <section className="card home-score-strip" aria-label="With Score">
      <div className="home-score-head">
        <span className="smk home-strip-mark">S</span>
        <div>
          <b>With Score</b>
          {checking ? (
            <span>Checking with Score…</span>
          ) : open.length === 0 ? (
            <span>Nothing right now. Ask about anything on this page with Ctrl J.</span>
          ) : (
            <Link href="/setup/audit">Recent work in the audit log →</Link>
          )}
        </div>
      </div>
      {open.length > 0 ? <ScoreJobsList jobs={open} /> : null}
      <HomeAskScoreButton />
    </section>
  );
}
