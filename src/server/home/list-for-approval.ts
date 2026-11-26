import type { Ctx } from "@/lib/ctx/types";
import type { SectionResult } from "./home-item";
import { loadPendingProposals } from "./load-pending-proposals";
import { softSection } from "./soft-section";

// Intake and agent proposals waiting for approval, for people who can approve.
export function listForApproval(ctx: Ctx): Promise<SectionResult> {
  return softSection("for-approval", () => loadPendingProposals(ctx));
}
