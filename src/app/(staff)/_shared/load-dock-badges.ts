import type { BadgeMap } from "@/components/shell/types";
import type { Ctx } from "@/lib/ctx/types";
import { overdueDeadlinesHref } from "@/lib/links/overdue-deadlines-href";
import { newFormResponsesLabel } from "@/lib/labels/new-form-responses-label";
import { countRunsNeedingAttention } from "@/server/automations/count-runs-needing-attention";
import { getTaskCounts } from "@/server/tasks/get-task-counts";
import { loadTabCounts } from "./load-tab-counts";
import { zeroOnError } from "./zero-on-error";

// Counts for the dock (Work, Documents) and the section tabs (keyed by a page's badgeKey). A count that cannot be
// read, for example without permission, is left out, so the shell never fails because of a badge.
// Documents = the pending intake items (the mockup's Documents badge); envelopes and forms count on their own tabs.
// Every tab badge counts what is waiting on someone: a signer, a reviewer, a decision. Never drafts of the person's own.
export async function loadDockBadges(ctx: Ctx): Promise<BadgeMap> {
  const [counts, tasks, runs] = await Promise.all([
    loadTabCounts(ctx),
    zeroOnError(async () => (await getTaskCounts(ctx)).overdue),
    zeroOnError(() => countRunsNeedingAttention(ctx)),
  ]);
  const badges: BadgeMap = {};
  if (counts.overdue > 0) badges.overdue = { count: counts.overdue, tone: "red", label: counts.overdue === 1 ? "overdue deadline" : "overdue deadlines" };
  // The E-signing count is the envelopes waiting for a signer: the same number as the Waiting tab on that page.
  if (counts.envelopes > 0) badges.envelopes = { count: counts.envelopes, label: counts.envelopes === 1 ? "envelope waiting for a signer" : "envelopes waiting for a signer" };
  if (counts.forms > 0) badges.forms = { count: counts.forms, label: newFormResponsesLabel(counts.forms) };
  if (counts.intake > 0) badges.intake = { count: counts.intake, label: counts.intake === 1 ? "item waiting in the inbox" : "items waiting in the inbox" };
  if (counts.mcp > 0) badges.mcp = { count: counts.mcp, label: counts.mcp === 1 ? "item from an agent waiting for a decision" : "items from agents waiting for a decision" };
  const runsLabel = runs === 1 ? "automation run needing attention" : "automation runs needing attention";
  if (runs > 0) badges.automations = { count: runs, tone: "red", label: runsLabel };
  const work = counts.overdue + tasks + runs;
  if (work > 0) {
    const parts = [counts.overdue > 0 ? counts.overdue + (counts.overdue === 1 ? " overdue deadline" : " overdue deadlines") : "", tasks > 0 ? tasks + (tasks === 1 ? " overdue task" : " overdue tasks") : "", runs > 0 ? runs + " " + runsLabel : ""];
    // Late filings open the overdue deadlines, also when tasks are late too; only late tasks open the late tasks.
    // Runs needing attention open last: only when nothing else is late.
    const href = counts.overdue > 0 ? overdueDeadlinesHref() : tasks > 0 ? "/tasks?quick=overdue" : "/automations?show=attention";
    badges.work = { count: work, tone: "red", label: parts.filter(Boolean).join(" and "), href };
  }
  if (counts.intake > 0) badges.docs = { count: counts.intake, tone: "red", label: counts.intake === 1 ? "item waiting in the intake inbox" : "items waiting in the intake inbox" };
  return badges;
}
