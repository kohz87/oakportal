import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError } from "@/lib/errors";
import { codeInSentence } from "@/lib/labels/code-in-sentence";

// Links an officer who has no contact to one, inside the caller's transaction, and audits both the officer's company and the contact. The caller has checked the companies update permission and that the company is live.
export async function linkOfficerContact(
  tx: ScopedTx,
  ctx: Ctx,
  officer: { id: string; companyId: string; name: string; role: string },
  companyName: string,
  contact: { id: string; fullName: string },
): Promise<void> {
  const updated = await tx.companyOfficer.updateMany({ where: { id: officer.id, contactId: null }, data: { contactId: contact.id } });
  if (updated.count !== 1) throw new ConflictError("This officer was changed by someone else. Try again.");
  await writeAudit(tx, ctx, {
    action: "COMPANY_OFFICER_UPDATED",
    resource: "companies",
    resourceId: officer.companyId,
    summary: "Linked officer " + officer.name + " to a contact",
    before: { officerId: officer.id, contactId: null },
    after: { officerId: officer.id, contactId: contact.id },
  });
  await writeAudit(tx, ctx, {
    action: "CONTACT_LINKED",
    resource: "contacts",
    resourceId: contact.id,
    summary: "Linked " + contact.fullName + " to " + companyName + " as " + codeInSentence(officer.role),
  });
}
