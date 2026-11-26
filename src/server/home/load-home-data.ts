import type { Ctx } from "@/lib/ctx/types";
import { isScoreConnected } from "./is-score-connected";
import { makeHomeClock } from "./home-clock";
import type { HomeItem, SectionResult } from "./home-item";
import { listDueThisWeek, type DueThisWeek } from "./list-due-this-week";
import { listForApproval } from "./list-for-approval";
import { listNeedAFix } from "./list-need-a-fix";
import { loadStartHere } from "./load-start-here";

export interface HomeData {
  scoreConnected: boolean;
  startHere: HomeItem | null;
  needAFix: SectionResult;
  forApproval: SectionResult;
  dueThisWeek: DueThisWeek;
}

// Everything the Home page shows. Each part loads in parallel and fails soft.
export async function loadHomeData(ctx: Ctx, now: Date): Promise<HomeData> {
  const clock = makeHomeClock(now);
  const [scoreConnected, startHere, needAFix, forApproval, dueThisWeek] = await Promise.all([
    isScoreConnected(ctx),
    loadStartHere(ctx, clock),
    listNeedAFix(ctx),
    listForApproval(ctx),
    listDueThisWeek(ctx, clock),
  ]);
  return { scoreConnected, startHere, needAFix, forApproval, dueThisWeek };
}
