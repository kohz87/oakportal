import { z } from "zod";
import { compareOfficerRole } from "@/lib/contacts/compare-officer-role";
import { groupSamePerson } from "@/lib/contacts/group-same-person";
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

// Saves a signer's email to Contacts: an officer's person gets a contact and every officer record of that person is linked to it, or someone
// else gets a contact. A live contact that already has the email under the same name is reused; under another name nothing is written. A person
// with one post already linked has the other posts linked to that contact. Runs in one transaction; a company lock and an email lock stop two
// saves making two contacts.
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
    // The person's officer records that have no contact yet.
    let unlinked: { id: string; companyId: string; name: string; role: string }[] = [];
    let companyName = "";
    if (data.officerId !== undefined) {
      const asked = await tx.companyOfficer.findFirst({ where: { id: data.officerId }, select: { companyId: true } });
      if (!asked) throw new NotFoundError("Officer not found.");
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"signer-officers:" + ctx.workspaceId + ":" + asked.companyId}))`;
      // Read after the lock: another save may have linked this person while we waited.
      const found = await tx.companyOfficer.findFirst({ where: { id: data.officerId } });
      if (!found) throw new NotFoundError("Officer not found.");
      const company = await tx.company.findFirst({ where: { id: found.companyId, deletedAt: null }, select: { name: true } });
      if (!company) throw new NotFoundError("Company not found.");
      if (!found.isCurrent) throw new ConflictError(found.name + " is no longer an officer of this company.");
      const current = await tx.companyOfficer.findMany({
        where: { companyId: found.companyId, isCurrent: true },
        orderBy: [{ name: "asc" }, { id: "asc" }],
        select: { id: true, companyId: true, name: true, role: true, contactId: true, idNumberHash: true },
      });
      const inOrder = current.sort((a, b) => compareOfficerRole(a.role, b.role));
      const person = groupSamePerson(inOrder).find((group) => group.some((officer) => officer.id === found.id)) ?? [];
      unlinked = person.filter((officer) => officer.contactId === null);
      companyName = company.name;
      name = found.name;
      // The given record's own contact wins; otherwise a live contact of another of the person's posts.
      const contactIds = [found.contactId, ...person.map((officer) => officer.contactId)].filter((id): id is string => id !== null);
      const live = await tx.contact.findMany({ where: { id: { in: contactIds }, deletedAt: null }, select: { id: true, fullName: true } });
      if (found.contactId !== null && !live.some((contact) => contact.id === found.contactId)) {
        throw new ConflictError("This officer is linked to an archived contact.");
      }
      const linked = contactIds.flatMap((id) => live.find((contact) => contact.id === id) ?? [])[0];
      if (linked) {
        if (signerContactIds.includes(linked.id)) return { kind: "already-signer", name: shown(found.name) };
        for (const officer of unlinked) await linkOfficerContact(tx, ctx, officer, companyName, linked);
        return { kind: "saved", contactId: linked.id };
      }
      if (isCompanyOfficer(found)) throw new ValidationError(found.name + " is a company, so it is not saved to Contacts as a person.");
    }
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"signer-contact:" + ctx.workspaceId + ":" + email.toLowerCase()}))`;
    const found = await findContactByEmail(tx, email, name);
    if (found?.kind === "other") return { kind: "other-name", name: shown(found.name) };
    if (found?.kind === "same" && signerContactIds.includes(found.id)) return { kind: "already-signer", name: shown(found.name) };
    const contact = found
      ? { id: found.id, fullName: found.name }
      : await writeContactRow(tx, ctx, parseOrThrow(createContactSchema, { contactType: "INDIVIDUAL", fullName: name, details: [{ detailType: "EMAIL", value: email, isPrimary: true }] }));
    for (const officer of unlinked) await linkOfficerContact(tx, ctx, officer, companyName, contact);
    return { kind: "saved", contactId: contact.id };
  });
}
