import type { BadgeMap } from "@/components/shell/types";
import type { Ctx } from "@/lib/ctx/types";
import { getTaskCounts } from "@/server/tasks/get-task-counts";
import { loadTabCounts } from "./load-tab-counts";
import { zeroOnError } from "./zero-on-error";

// Counts for the dock (Work, Documents) and the section tabs (keyed by a page's badgeKey). A count that cannot be
// read, for example without permission, is left out, so the shell never fails because of a badge.
// Documents = envelopes needing attention + forms to finish + pending intake items.
export async function loadDockBadges(ctx: Ctx): Promise<BadgeMap> {
  const [counts, tasks] = await Promise.all([
    loadTabCounts(ctx),
    zeroOnError(async () => (await getTaskCounts(ctx)).overdue),
  ]);
  const badges: BadgeMap = {};
  if (counts.overdue > 0) badges.overdue = { count: counts.overdue, tone: "red" };
  if (counts.envelopes > 0) badges.envelopes = { count: counts.envelopes };
  if (counts.forms > 0) badges.forms = { count: counts.forms };
  if (counts.intake > 0) badges.intake = { count: counts.intake };
  if (counts.mcp > 0) badges.mcp = { count: counts.mcp };
  const work = counts.overdue + tasks;
  if (work > 0) badges.work = { count: work, tone: "red" };
  const docs = counts.envelopeAttention + counts.forms + counts.intake;
  if (docs > 0) badges.docs = { count: docs, tone: "red" };
  return badges;
}
