import { z } from "zod";
import { isInOffice } from "@/lib/companies/is-in-office";
import { compareOfficerRole } from "@/lib/contacts/compare-officer-role";
import { groupSamePerson } from "@/lib/contacts/group-same-person";
import { isCompanyOfficer } from "@/lib/contacts/is-company-officer";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { sgToday } from "@/lib/deadlines/sg-today";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { inOfficeWhere } from "@/server/companies/in-office-where";
import { linkOfficerContact } from "@/server/companies/link-officer-contact";
import { lockCompanyPeople } from "@/server/companies/same-person/lock-company-people";
import { findContactByEmail } from "@/server/contacts/find-contact-by-email";
import { createContactSchema } from "@/server/contacts/schemas";
import { withPersonKeys } from "@/server/contacts/with-person-keys";
import { writeContactRow } from "@/server/contacts/write-contact-row";

// What saving a signer to Contacts did. A name is given only when the caller may read contacts.
export type SignerContactOutcome =
  | { kind: "saved"; contactId: string }
  // Someone else's email is already in Contacts: the signer is linked to that contact and nothing is written.
  | { kind: "existing"; contactId: string; name: string | null }
  | { kind: "other-name"; name: string | null }
  | { kind: "already-signer"; name: string | null };

const saveSignerContactSchema = z
  .object({
    officerId: z.string().min(1).max(100).optional(),
    name: z.string().trim().min(1).max(200).optional(),
    // Empty when there is none: the contact is then made from the name alone.
    email: z.union([z.literal(""), z.string().trim().pipe(z.email("Enter a valid email address.").max(200))]).default(""),
    signerContactIds: z.array(z.string().min(1).max(100)).max(200).default([]),
  })
  .refine((input) => input.officerId !== undefined || input.name !== undefined, { message: "Give a name or an officer." });

// Saves a signer to Contacts. An officer's person gets a contact (under the name typed, else the register's) and every officer record of that person is linked to it: a live contact with
// the email under the same name is reused; under another name nothing is written. A person with one post already linked has the other posts
// linked to that contact; posts that only have the name in common are not touched (groupSamePerson). Someone else gets a contact from the name and the email if there is one, or is linked to the live contact that
// already has the email. Runs in one transaction; a company lock and an email (else name) lock stop two saves making two contacts.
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
      await lockCompanyPeople(tx, ctx.workspaceId, asked.companyId);
      // Read after the lock: another save may have linked this person while we waited.
      const found = await tx.companyOfficer.findFirst({ where: { id: data.officerId } });
      if (!found) throw new NotFoundError("Officer not found.");
      const company = await tx.company.findFirst({ where: { id: found.companyId, deletedAt: null }, select: { name: true } });
      if (!company) throw new NotFoundError("Company not found.");
      if (!isInOffice(found, sgToday())) throw new ConflictError(found.name + " is not an officer of this company today.");
      const current = await tx.companyOfficer.findMany({
        where: { companyId: found.companyId, ...inOfficeWhere() },
        orderBy: [{ name: "asc" }, { id: "asc" }],
        select: { id: true, companyId: true, name: true, role: true, contactId: true, idNumberHash: true, idNumberPrefix: true, idNumberLast4: true },
      });
      const inOrder = current.sort((a, b) => compareOfficerRole(a.role, b.role));
      const person = groupSamePerson(await withPersonKeys(tx, inOrder)).find((group) => group.some((officer) => officer.id === found.id)) ?? [];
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
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"signer-contact:" + ctx.workspaceId + ":" + (email || name).toLowerCase()}))`;
    const someoneElse = data.officerId === undefined;
    let found = email === "" ? null : await findContactByEmail(tx, email, name);
    // An officer renamed in the edit form: a contact under the typed name is that person too.
    if (found?.kind === "other" && !someoneElse && data.name !== undefined) {
      const typed = await findContactByEmail(tx, email, data.name);
      if (typed?.kind === "same") found = typed;
    }
    if (found?.kind === "other" && !someoneElse) return { kind: "other-name", name: shown(found.name) };
    if (found && signerContactIds.includes(found.id)) return { kind: "already-signer", name: shown(found.name) };
    if (found && someoneElse) return { kind: "existing", contactId: found.id, name: shown(found.name) };
    const contact = found
      ? { id: found.id, fullName: found.name }
      : await writeContactRow(tx, ctx, parseOrThrow(createContactSchema, { contactType: "INDIVIDUAL", fullName: data.name ?? name, details: email === "" ? [] : [{ detailType: "EMAIL", value: email, isPrimary: true }] }));
    for (const officer of unlinked) await linkOfficerContact(tx, ctx, officer, companyName, contact);
    return { kind: "saved", contactId: contact.id };
  });
}
