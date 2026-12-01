import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { decryptIdNumber } from "@/lib/crypto/id-number/decrypt-id-number";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { revealIdNumberSchema } from "./schemas";

// Returns the plain ID number. The caller must give a reason (5 to 200 characters), which goes into the audit entry. Only callers who can edit contacts (contacts update) may reveal it, and every reveal is audited
// in the same transaction, so a reveal without an audit entry cannot happen.
export async function revealIdNumber(ctx: Ctx, input: unknown): Promise<string> {
  await requirePermission(ctx, "contacts", "update");
  const { contactId, reason } = parseOrThrow(revealIdNumberSchema, input);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const contact = await tx.contact.findFirst({
      where: { id: contactId, deletedAt: null },
      select: { id: true, idNumberEncrypted: true },
    });
    if (!contact) throw new NotFoundError("Contact not found.");
    if (!contact.idNumberEncrypted) throw new NotFoundError("No ID number is recorded for this contact.");
    const plain = decryptIdNumber(contact.idNumberEncrypted);
    // The reason is free text and may hold an ID number, so it is stored masked.
    const reasonText = maskIdText(reason);
    await writeAudit(tx, ctx, {
      action: "VIEW",
      resource: "contacts",
      resourceId: contactId,
      summary: "Full ID number revealed. Reason: " + reasonText,
      after: { reason: reasonText },
    });
    return plain;
  });
}
