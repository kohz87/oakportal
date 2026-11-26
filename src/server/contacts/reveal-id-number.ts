import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { decryptIdNumber } from "@/lib/crypto/id-number/decrypt-id-number";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { revealIdNumberSchema } from "./schemas";

// Returns the plain ID number. Only callers who can edit contacts (contacts update) may reveal it, and every reveal is audited
// in the same transaction, so a reveal without an audit entry cannot happen.
export async function revealIdNumber(ctx: Ctx, input: unknown): Promise<string> {
  await requirePermission(ctx, "contacts", "update");
  const { contactId } = parseOrThrow(revealIdNumberSchema, input);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const contact = await tx.contact.findFirst({
      where: { id: contactId, deletedAt: null },
      select: { id: true, idNumberEncrypted: true },
    });
    if (!contact) throw new NotFoundError("Contact not found.");
    if (!contact.idNumberEncrypted) throw new NotFoundError("No ID number is recorded for this contact.");
    const plain = decryptIdNumber(contact.idNumberEncrypted);
    await writeAudit(tx, ctx, {
      action: "VIEW",
      resource: "contacts",
      resourceId: contactId,
      summary: "Full ID number revealed",
    });
    return plain;
  });
}
