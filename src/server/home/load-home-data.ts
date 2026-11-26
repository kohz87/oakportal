import type { Ctx } from "@/lib/ctx/types";
import { buildStartHere } from "./build-start-here";
import { isScoreConnected } from "./is-score-connected";
import { makeHomeClock } from "./home-clock";
import type { HomeItem, SectionResult } from "./home-item";
import { listDueThisWeek, type DueThisWeek } from "./list-due-this-week";
import { listNeedAFix } from "./list-need-a-fix";
import { loadHomeSources } from "./load-home-sources";

export interface HomeData {
  scoreConnected: boolean;
  startHere: HomeItem | null;
  needAFix: SectionResult;
  forApproval: SectionResult;
  dueThisWeek: DueThisWeek;
}

// Everything the Home page shows. The shared sources are read once and feed Start here, Need a fix and For approval;
// each part fails soft.
export async function loadHomeData(ctx: Ctx, now: Date): Promise<HomeData> {
  const clock = makeHomeClock(now);
  const [scoreConnected, sources, dueThisWeek] = await Promise.all([
    isScoreConnected(ctx),
    loadHomeSources(ctx, clock),
    listDueThisWeek(ctx, clock),
  ]);
  const startHere = buildStartHere(sources);
  const needAFix = await listNeedAFix(ctx, sources, startHere);
  return { scoreConnected, startHere, needAFix, forApproval: sources.proposals, dueThisWeek };
}
