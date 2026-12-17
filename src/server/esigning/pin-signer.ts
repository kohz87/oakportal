import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { writeAudit } from "@/lib/audit/write-audit";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";

const pinSignerSchema = z.object({ contactId: z.string().min(1).max(100) });

// Pins a contact as a quick signer for the whole workspace. The contact must be live and have an email. Pinning someone already pinned changes
// nothing and writes no audit entry.
export async function pinSigner(ctx: Ctx, input: unknown): Promise<void> {
  const { contactId } = parseOrThrow(pinSignerSchema, input);
  await requirePermission(ctx, "esigning", "create");
  await requirePermission(ctx, "contacts", "read");
  if (ctx.userId === null) throw new Error("Cannot pin a signer without a user.");
  const pinnedById = ctx.userId;
  await getScopedDb(ctx).$transaction(async (tx) => {
    const contact = await tx.contact.findFirst({ where: { id: contactId, deletedAt: null }, select: { id: true, fullName: true } });
    if (!contact) throw new NotFoundError("Contact not found.");
    const email = await tx.contactDetail.findFirst({ where: { contactId, detailType: "EMAIL", deletedAt: null }, select: { id: true } });
    if (!email) throw new ValidationError("Save an email for " + contact.fullName + " to Contacts first.");
    // ON CONFLICT DO NOTHING: a second pin of the same person, even a race, adds no row and no audit entry.
    const made = await tx.esigningPinnedSigner.createMany({
      data: [{ workspaceId: ctx.workspaceId, contactId, pinnedById }],
      skipDuplicates: true,
    });
    if (made.count === 0) return;
    await writeAudit(tx, ctx, {
      action: "ESIGNING_SIGNER_PINNED",
      resource: "contacts",
      resourceId: contactId,
      summary: "Pinned " + contact.fullName + " as a quick signer",
    });
  });
}
