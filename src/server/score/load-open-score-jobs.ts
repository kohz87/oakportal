import type { Ctx } from "@/lib/ctx/types";
import type { ScoreJobView } from "@/lib/score/score-job-view";
import { HOUR_MS } from "@/lib/time/ms-constants";
import { SCORE_JOB_OPEN_HOURS } from "@/server/home/score-work-types";
import { prepareWorkAsks } from "./prepare-work-asks";

export const SCORE_JOBS_SHOWN = 10;
const MOST_SILENT = 20;

// The jobs a "With Score" strip shows, from the newest first: those that have not ended, at most 10, each with its state. A job of which
// Score says nothing counts as open for 24 hours only; one with a state stays however old it is. It asks in rounds, each for as many
// jobs as there are places left, so never about a job that has no place. After 20 without an answer it stops: Score is not telling.
export async function loadOpenScoreJobs(ctx: Ctx, links: readonly ScoreJobView[], now: Date): Promise<ScoreJobView[]> {
  const since = now.getTime() - SCORE_JOB_OPEN_HOURS * HOUR_MS;
  const ask = prepareWorkAsks(ctx);
  // Several links can lead to one job of Score (a call sent twice): it takes one place, that of the newest.
  const seen = new Set<string>();
  const jobs = links.filter((link) => {
    const key = link.kind + " " + (link.jobId ?? link.queueId ?? "link " + link.id);
    return !seen.has(key) && seen.add(key);
  });
  const open: ScoreJobView[] = [];
  let silent = 0;
  let next = 0;
  while (next < jobs.length && open.length < SCORE_JOBS_SHOWN && silent < MOST_SILENT) {
    const round = jobs.slice(next, next + SCORE_JOBS_SHOWN - open.length);
    next += round.length;
    const answers = await Promise.all(round.map(ask));
    round.forEach((job, index) => {
      const answer = answers[index]!;
      if (answer.silent) silent += 1;
      if (answer.state === "ended" || (answer.state === null && job.createdAt.getTime() < since)) return;
      open.push({ ...job, state: answer.state });
    });
  }
  return open;
}
