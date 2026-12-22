import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { linkProposalRecord } from "@/server/intake/link-proposal-record";

// When the response has a pending intake item and the person may approve intake, links that item the same way.
// "none": no pending item. "skipped": there is one, but the person may not approve intake or it was decided meanwhile.
export async function linkPendingIntake(
  ctx: Ctx,
  submissionId: string,
  links: { companyId?: string; contactId?: string },
): Promise<"linked" | "skipped" | "none"> {
  const proposal = await getScopedDb(ctx).proposal.findFirst({
    where: { sourceKind: "FORM", sourceRef: submissionId, status: "PENDING" },
    select: { id: true },
  });
  if (!proposal) return "none";
  if (!(await hasPermission(ctx, "intake", "approve"))) return "skipped";
  try {
    await linkProposalRecord(ctx, { proposalId: proposal.id, companyId: links.companyId, contactId: links.contactId });
    return "linked";
  } catch (err) {
    // The response link is already saved. An item that was decided or removed meanwhile is not an error for it.
    if (err instanceof ConflictError || err instanceof NotFoundError) return "skipped";
    throw err;
  }
}
