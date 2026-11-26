import type { Ctx } from "@/lib/ctx/types";
import type { HomeClock } from "./home-clock";
import type { HomeItem, SectionResult } from "./home-item";
import { loadAttentionEnvelopeItems } from "./load-attention-envelope-items";
import { loadCoverageItems } from "./load-coverage-items";
import { loadOverdueDeadlineItems } from "./load-overdue-deadline-items";
import { loadOverdueRequestItems } from "./load-overdue-request-items";
import { loadOverdueTaskItems } from "./load-overdue-task-items";
import { loadPendingProposals } from "./load-pending-proposals";
import { softSection } from "./soft-section";

// The sources Start here, Need a fix and For approval share. Each is read once per page load and fails soft.
export interface HomeSources {
  deadlines: SectionResult;
  tasks: SectionResult;
  envelopes: SectionResult;
  proposals: SectionResult;
  coverage: SectionResult;
  blockingCoverage: HomeItem[];
  requests: SectionResult;
}

export async function loadHomeSources(ctx: Ctx, clock: HomeClock, companyId?: string): Promise<HomeSources> {
  let blockingCoverage: HomeItem[] = [];
  const [deadlines, tasks, envelopes, proposals, coverage, requests] = await Promise.all([
    softSection("overdue-deadlines", () => loadOverdueDeadlineItems(ctx, clock, companyId)),
    softSection("overdue-tasks", () => loadOverdueTaskItems(ctx, clock, companyId)),
    softSection("attention-envelopes", () => loadAttentionEnvelopeItems(ctx, companyId)),
    softSection("pending-approvals", () => loadPendingProposals(ctx, companyId)),
    softSection("coverage", async () => {
      const loaded = await loadCoverageItems(ctx, companyId);
      blockingCoverage = loaded.blocking;
      return loaded.all;
    }),
    softSection("overdue-requests", () => loadOverdueRequestItems(ctx, clock, companyId)),
  ]);
  return { deadlines, tasks, envelopes, proposals, coverage, blockingCoverage, requests };
}
