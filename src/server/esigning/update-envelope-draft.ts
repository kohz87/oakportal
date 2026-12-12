import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { findLinksToClear } from "./find-links-to-clear";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { updateEnvelopeDraftSchema } from "./schemas";
import { writeEnvelopeEvent } from "./write-envelope-event";

// Changes the title, company or message of a draft. Only the fields given change; companyId null makes it ad hoc.
// Changing the company never deletes a signer: a signer whose officer or contact link does not belong to the new
// company keeps their name and email but loses the link. Returns how many links were cleared, and on whom.
export async function updateEnvelopeDraft(ctx: Ctx, input: unknown): Promise<{ clearedLinks: number; clearedRecipientIds: string[] }> {
  const data = parseOrThrow(updateEnvelopeDraftSchema, input);
  personUserId(ctx, "change envelopes");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertDraftEnvelope(envelope);
  const scoped = getScopedDb(ctx);
  const companyChanges = data.companyId !== undefined && data.companyId !== envelope.companyId;
  if (companyChanges && data.companyId) {
    const company = await scoped.company.findFirst({ where: { id: data.companyId, deletedAt: null }, select: { id: true } });
    if (!company) throw new ValidationError("Choose a company in this workspace.", { companyId: ["Company not found."] });
  }
  const clearIds = companyChanges ? await findLinksToClear(ctx, envelope.id, data.companyId ?? null) : [];
  await scoped.$transaction(async (tx) => {
    await tx.esigningEnvelope.update({
      where: { id: envelope.id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(companyChanges ? { companyId: data.companyId } : {}),
        ...(data.message !== undefined ? { message: data.message } : {}),
      },
    });
    if (clearIds.length > 0) {
      await tx.esigningEnvelopeRecipient.updateMany({ where: { id: { in: clearIds } }, data: { contactId: null, officerId: null } });
    }
    await writeAudit(tx, ctx, {
      action: "ESIGNING_DRAFT_UPDATED",
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Updated draft " + (data.title ?? envelope.title),
      before: { title: envelope.title, companyId: envelope.companyId },
      after: { title: data.title ?? envelope.title, companyId: companyChanges ? data.companyId : envelope.companyId },
    });
    await writeEnvelopeEvent(tx, ctx, {
      envelopeId: envelope.id,
      action: "CORRECTED",
      metadata: { change: "draft", companyChanged: companyChanges, clearedLinks: clearIds.length },
    });
  });
  return { clearedLinks: clearIds.length, clearedRecipientIds: clearIds };
}
