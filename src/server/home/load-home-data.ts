import type { Ctx } from "@/lib/ctx/types";
import type { ScoreJobView } from "@/lib/score/score-job-view";
import { buildStartHere } from "./build-start-here";
import { isScoreConnected } from "./is-score-connected";
import { makeHomeClock } from "./home-clock";
import type { HomeItem, SectionResult } from "./home-item";
import { listDueThisWeek, type DueThisWeek } from "./list-due-this-week";
import { listNeedAFix } from "./list-need-a-fix";
import { needFixTotal } from "./need-fix-total";
import { loadHomeSources } from "./load-home-sources";
import { loadScoreJobsSoft } from "./load-score-jobs-soft";
import { loadScoreWork } from "./load-score-work";
import { loadStartHereScore, type StartHereScore } from "./load-start-here-score";
import { tagScoreItems } from "./tag-score-items";

export interface HomeData {
  scoreConnected: boolean;
  startHere: HomeItem | null;
  // Which Score box the Start here card shows. Null when there is no Start here item.
  startHereScore: StartHereScore | null;
  needAFix: SectionResult;
  // Everything that needs a fix, the Start here item included when it is one: the headline number.
  needFixTotal: number;
  forApproval: SectionResult;
  dueThisWeek: DueThisWeek;
  // Score's recent jobs for the "With Score" strip, before Score is asked how they stand.
  scoreJobs: ScoreJobView[];
}

// Everything the Home page shows. The shared sources are read once and feed Start here, Need a fix and For approval;
// each part fails soft. A company id (the top-bar choice) limits every list and count to that company, as in V14. Score's work is read once for every shown row, so the Score tag needs no query per row.
export async function loadHomeData(ctx: Ctx, now: Date, companyId?: string): Promise<HomeData> {
  const clock = makeHomeClock(now);
  const [scoreConnected, sources, dueThisWeek] = await Promise.all([
    isScoreConnected(ctx),
    loadHomeSources(ctx, clock, companyId),
    listDueThisWeek(ctx, clock, companyId),
  ]);
  const picked = buildStartHere(sources);
  const needAFix = await listNeedAFix(ctx, sources, picked, companyId);
  const shown = [
    ...(picked ? [picked] : []),
    ...needAFix.items,
    ...sources.proposals.items,
    ...dueThisWeek.groups.flatMap((group) => group.items),
  ];
  const [work, scoreJobs] = await Promise.all([
    scoreConnected ? loadScoreWork(ctx, shown, now) : Promise.resolve(new Map()),
    scoreConnected ? loadScoreJobsSoft(ctx) : Promise.resolve([]),
  ]);
  const startHere = picked ? (tagScoreItems([picked], work)[0] ?? picked) : null;
  const startHereScore = startHere ? await loadStartHereScore(ctx, startHere, scoreConnected, work.get(startHere.id), now) : null;
  return {
    scoreConnected,
    startHere,
    startHereScore,
    needAFix: { ...needAFix, items: tagScoreItems(needAFix.items, work) },
    needFixTotal: needFixTotal(needAFix.count, picked),
    forApproval: { ...sources.proposals, items: tagScoreItems(sources.proposals.items, work) },
    dueThisWeek: {
      ...dueThisWeek,
      groups: dueThisWeek.groups.map((group) => ({ ...group, items: tagScoreItems(group.items, work) })),
    },
    scoreJobs,
  };
}
