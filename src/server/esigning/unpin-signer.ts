import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";

const unpinSignerSchema = z.object({ contactId: z.string().min(1).max(100) });

// Takes a contact off the quick signers. A contact that is not pinned changes nothing and writes no audit entry.
export async function unpinSigner(ctx: Ctx, input: unknown): Promise<void> {
  const { contactId } = parseOrThrow(unpinSignerSchema, input);
  await requirePermission(ctx, "esigning", "create");
  await requirePermission(ctx, "contacts", "read");
  await getScopedDb(ctx).$transaction(async (tx) => {
    const removed = await tx.esigningPinnedSigner.deleteMany({ where: { contactId } });
    if (removed.count === 0) return;
    const contact = await tx.contact.findFirst({ where: { id: contactId }, select: { fullName: true } });
    await writeAudit(tx, ctx, {
      action: "ESIGNING_SIGNER_UNPINNED",
      resource: "contacts",
      resourceId: contactId,
      summary: "Unpinned " + (contact?.fullName ?? "a contact") + " from quick signers",
    });
  });
}
