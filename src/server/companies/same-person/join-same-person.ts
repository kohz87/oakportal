import { randomUUID } from "node:crypto";
import { z } from "zod";
import { groupSamePerson } from "@/lib/contacts/group-same-person";
import { whyNotOnePerson, type NotOnePerson } from "@/lib/contacts/same-person/why-not-one-person";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertCompanyLive } from "../assert-company-live";
import { contactForPerson } from "./contact-for-person";
import { PERSON_JOINED } from "./joined-schema";
import { loadPersonEntries } from "./load-person-entries";
import { lockCompanyPeople } from "./lock-company-people";

const joinSchema = z.object({ companyId: z.string().min(1).max(100), keys: z.tuple([z.string().max(100), z.string().max(100)]) });

const REFUSED: Record<NotOnePerson, string> = {
  name: "These two have different names, so nothing was changed.",
  number: "Their ID numbers are not the same, so they are recorded as two people. If one is wrong, correct it on the company's page first.",
  nationality: "Their nationalities differ, so they are recorded as two people. If one is wrong, correct it on the company's page first.",
  kind: "One of them is recorded as a company and the other as a person, so nothing was changed.",
  contacts: "Each has a contact of their own. Merge the two contacts in Contacts instead.",
};

/** A person two entries were said to be: joinId undoes it. entryKeys: all their posts and holdings. */
export type SamePersonJoined = { joinId: string; name: string; contactId: string; entryKeys: string[] };

// "Yes, one person": links all the posts and holdings of two people of a company to one contact, the one that one of them has, else one made from what they hold. Needs the right to edit the company, and to add contacts when one is made. What is
// recorded is read again under the company's lock, and two people whose numbers, nationalities or contacts differ are refused. Written to the history of both, from which undoSamePerson takes it back.
export async function joinSamePerson(ctx: Ctx, input: unknown): Promise<SamePersonJoined> {
  const { companyId, keys } = parseOrThrow(joinSchema, input);
  await requirePermission(ctx, "companies", "update");
  const mayMakeContact = await hasPermission(ctx, "contacts", "create");
  return getScopedDb(ctx).$transaction(async (tx) => {
    await assertCompanyLive(tx, companyId);
    await lockCompanyPeople(tx, ctx.workspaceId, companyId);
    const people = groupSamePerson(await loadPersonEntries(tx, companyId));
    const [one, two] = keys.map((key) => people.find((entries) => entries.some((entry) => entry.key === key)));
    if (!one || !two) throw new ConflictError("One of them is not on the company's record any more. Load the page again.");
    if (one === two) throw new ConflictError(one[0]!.name + " is one person already. Load the page again.");
    const why = whyNotOnePerson(one, two);
    if (why) throw new ConflictError(REFUSED[why]);
    const entries = [...one, ...two];
    const { name } = one[0]!;
    const known = entries.find(({ contactId }) => contactId)?.contactId;
    const live = known ? await tx.contact.findFirst({ where: { id: known, deletedAt: null }, select: { id: true, fullName: true } }) : null;
    if (known && !live) throw new ConflictError("The contact of " + name + " is in the recycle bin. Restore it in Contacts first.");
    const contact = live ? { ...live, isMade: false } : await contactForPerson(tx, ctx, entries, mayMakeContact);
    const unlinked = (kind: string) => entries.flatMap(({ key, contactId }) => (!contactId && key.startsWith(kind + ":") ? [key.slice(kind.length + 1)] : []));
    const [officerIds, shareholderIds] = [unlinked("officer"), unlinked("shareholder")];
    const linked = [
      await tx.companyOfficer.updateMany({ where: { id: { in: officerIds }, companyId, contactId: null }, data: { contactId: contact.id } }),
      await tx.companyShareholder.updateMany({ where: { id: { in: shareholderIds }, companyId, contactId: null }, data: { contactId: contact.id } }),
    ];
    if (linked[0]!.count + linked[1]!.count !== officerIds.length + shareholderIds.length) throw new ConflictError(name + " was changed by someone else. Try again.");
    const joinId = randomUUID();
    const summary = "Said that the two entries of " + name + " are one person";
    await writeAudit(tx, ctx, { action: PERSON_JOINED, resource: "companies", resourceId: companyId, summary, after: { joinId, name, contactId: contact.id, isContactMade: contact.isMade, officerIds, shareholderIds } });
    const company = await tx.company.findFirst({ where: { id: companyId }, select: { name: true } });
    await writeAudit(tx, ctx, { action: "CONTACT_LINKED", resource: "contacts", resourceId: contact.id, summary: "Linked " + contact.fullName + " to all entries of " + name + " at " + (company?.name ?? "the company") });
    return { joinId, name, contactId: contact.id, entryKeys: entries.map(({ key }) => key) };
  });
}
