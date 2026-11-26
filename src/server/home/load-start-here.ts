import type { Ctx } from "@/lib/ctx/types";
import { pickStartHere } from "./pick-start-here";
import type { HomeClock } from "./home-clock";
import type { HomeItem } from "./home-item";
import { softSection } from "./soft-section";
import { loadOverdueDeadlineItems } from "./load-overdue-deadline-items";
import { loadOverdueTaskItems } from "./load-overdue-task-items";
import { loadAttentionEnvelopeItems } from "./load-attention-envelope-items";
import { loadPendingProposals } from "./load-pending-proposals";
import { loadCoverageItems } from "./load-coverage-items";
import { loadOverdueRequestItems } from "./load-overdue-request-items";

// The single most urgent item across every source, or null when nothing is urgent. Each source fails soft.
export async function loadStartHere(ctx: Ctx, clock: HomeClock): Promise<HomeItem | null> {
  const sections = await Promise.all([
    softSection("overdue-deadlines", () => loadOverdueDeadlineItems(ctx, clock)),
    softSection("overdue-tasks", () => loadOverdueTaskItems(ctx, clock)),
    softSection("attention-envelopes", () => loadAttentionEnvelopeItems(ctx)),
    softSection("pending-approvals", () => loadPendingProposals(ctx)),
    softSection("coverage-errors", () => loadCoverageItems(ctx, true)),
    softSection("overdue-requests", () => loadOverdueRequestItems(ctx, clock)),
  ]);
  return pickStartHere(sections.flatMap((section) => section.items));
}
