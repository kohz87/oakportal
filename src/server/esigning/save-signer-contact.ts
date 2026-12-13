import { z } from "zod";
import { isCompanyOfficer } from "@/lib/contacts/is-company-officer";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { linkOfficerContact } from "@/server/companies/link-officer-contact";
import { findContactByEmail } from "@/server/contacts/find-contact-by-email";
import { createContactSchema } from "@/server/contacts/schemas";
import { writeContactRow } from "@/server/contacts/write-contact-row";

// What saving a signer to Contacts did. A name is given only when the caller may read contacts.
export type SignerContactOutcome =
  | { kind: "saved"; contactId: string }
  | { kind: "other-name"; name: string | null }
  | { kind: "already-signer"; name: string | null };

const saveSignerContactSchema = z
  .object({
    officerId: z.string().min(1).max(100).optional(),
    name: z.string().trim().min(1).max(200).optional(),
    email: z.string().trim().pipe(z.email("Enter a valid email address.").max(200)),
    signerContactIds: z.array(z.string().min(1).max(100)).max(200).default([]),
  })
  .refine((input) => input.officerId !== undefined || input.name !== undefined, { message: "Give a name or an officer." });

// Saves a signer's email to Contacts: an officer's person gets a contact and is linked to it, or someone else gets a contact. A live contact that already has the email under the same name is reused; under another name nothing is written. Runs in one transaction; two officer or email locks stop two saves making two contacts.
export async function saveSignerContact(ctx: Ctx, input: unknown): Promise<SignerContactOutcome> {
  const data = parseOrThrow(saveSignerContactSchema, input);
  await requirePermission(ctx, "contacts", "create");
  if (data.officerId !== undefined) await requirePermission(ctx, "companies", "update");
  const canRead = await hasPermission(ctx, "contacts", "read");
  const shown = (name: string) => (canRead ? name : null);
  const email = data.email;
  const signerContactIds = data.signerContactIds;
  return getScopedDb(ctx).$transaction(async (tx): Promise<SignerContactOutcome> => {
    let name = data.name ?? "";
    let officer: { id: string; companyId: string; name: string; role: string } | null = null;
    let companyName = "";
    if (data.officerId !== undefined) {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"signer-officer:" + ctx.workspaceId + ":" + data.officerId}))`;
      const found = await tx.companyOfficer.findFirst({ where: { id: data.officerId } });
      if (!found) throw new NotFoundError("Officer not found.");
      const company = await tx.company.findFirst({ where: { id: found.companyId, deletedAt: null }, select: { name: true } });
      if (!company) throw new NotFoundError("Company not found.");
      if (!found.isCurrent) throw new ConflictError(found.name + " is no longer an officer of this company.");
      // Another save may have linked this officer while we waited for the lock: that contact is used, and nothing is written.
      if (found.contactId !== null) {
        const linked = await tx.contact.findFirst({ where: { id: found.contactId, deletedAt: null }, select: { id: true } });
        if (!linked) throw new ConflictError("This officer is linked to an archived contact.");
        if (signerContactIds.includes(linked.id)) return { kind: "already-signer", name: shown(found.name) };
        return { kind: "saved", contactId: linked.id };
      }
      if (isCompanyOfficer(found)) throw new ValidationError(found.name + " is a company, so it is not saved to Contacts as a person.");
      officer = found;
      companyName = company.name;
      name = found.name;
    }
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"signer-contact:" + ctx.workspaceId + ":" + email.toLowerCase()}))`;
    const found = await findContactByEmail(tx, email, name);
    if (found?.kind === "other") return { kind: "other-name", name: shown(found.name) };
    if (found?.kind === "same" && signerContactIds.includes(found.id)) return { kind: "already-signer", name: shown(found.name) };
    const contact = found
      ? { id: found.id, fullName: found.name }
      : await writeContactRow(tx, ctx, parseOrThrow(createContactSchema, { contactType: "INDIVIDUAL", fullName: name, details: [{ detailType: "EMAIL", value: email, isPrimary: true }] }));
    if (officer) await linkOfficerContact(tx, ctx, officer, companyName, contact);
    return { kind: "saved", contactId: contact.id };
  });
}
