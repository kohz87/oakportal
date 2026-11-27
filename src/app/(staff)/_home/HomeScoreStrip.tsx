import Link from "next/link";
import { ScoreJobsList } from "@/components/score/home/ScoreJobsList";
import type { ScoreJobView } from "@/lib/score/score-job-view";
import { HomeAskScoreButton } from "./HomeAskScoreButton";

export interface HomeScoreStripProps {
  jobs: readonly ScoreJobView[];
}

// "Score is working on": Score's recent jobs, or a quiet line when it has none. Shown while Score is connected.
export function HomeScoreStrip({ jobs }: HomeScoreStripProps) {
  return (
    <section className="card home-score-strip" aria-label="Score is working on">
      <div className="home-score-head">
        <span className="smk home-strip-mark">S</span>
        <div>
          <b>Score is working on</b>
          {jobs.length === 0 ? (
            <span>Nothing right now. Ask about anything on this page with Ctrl J.</span>
          ) : (
            <Link href="/setup/audit">Recent work in the audit log →</Link>
          )}
        </div>
      </div>
      {jobs.length > 0 ? <ScoreJobsList jobs={jobs} /> : null}
      <HomeAskScoreButton />
    </section>
  );
}
