import { cache } from "react";
import type { Ctx } from "@/lib/ctx/types";
import { countOverdueDeadlines } from "@/server/deadlines/count-overdue-deadlines";
import { countEnvelopeBadges } from "@/server/esigning/count-envelope-badges";
import { countNewResponses } from "@/server/forms/count-new-responses";
import { countPendingIntake } from "@/server/intake/count-pending-intake";
import { zeroOnError } from "./zero-on-error";

export interface TabCounts {
  /** Open deadlines past due (Deadlines tab). */
  overdue: number;
  /** Envelopes sent or in progress (E-signing tab). */
  envelopes: number;
  /** Declined envelopes, the Needs attention tab (drafts have their own tab). */
  envelopeAttention: number;
  /** Form responses still waiting for review (Forms tab). */
  forms: number;
  /** Pending intake items (Intake inbox tab). */
  intake: number;
  /** Pending intake items from agents (MCP and agents tab). */
  mcp: number;
}

// The counts behind the section tabs. Cached per request by Ctx (requireCtx returns one Ctx per request), so the
// layout and any page that shows a tab count share one read. A count that cannot be read is 0.
export const loadTabCounts = cache(async (ctx: Ctx): Promise<TabCounts> => {
  const [overdue, envelopes, forms, intake] = await Promise.all([
    zeroOnError(() => countOverdueDeadlines(ctx)),
    countEnvelopeBadges(ctx).catch(() => ({ waiting: 0, attention: 0 })),
    zeroOnError(() => countNewResponses(ctx)),
    countPendingIntake(ctx).catch(() => ({ total: 0, agent: 0 })),
  ]);
  return {
    overdue,
    envelopes: envelopes.waiting,
    envelopeAttention: envelopes.attention,
    forms,
    intake: intake.total,
    mcp: intake.agent,
  };
});
