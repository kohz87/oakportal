import type { Ctx } from "@/lib/ctx/types";
import { isSameName } from "@/lib/contacts/is-same-name";
import { mapNationalityToCountry } from "@/lib/contacts/map-nationality-to-country";
import type { PersonEntry } from "@/lib/contacts/same-person/person-entry";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError, PermissionError } from "@/lib/errors";
import { idNumberKey } from "@/server/contacts/id-number-key";
import { idTypeApplies } from "@/server/contacts/id-type-applies";
import { createContactSchema } from "@/server/contacts/schemas";
import { writeContactRow } from "@/server/contacts/write-contact-row";

// The contact of a person whose posts and holdings have none: the one that has their number and name (isSameName) already, else one made from what the entries hold. Inside the caller's transaction. A number that another contact has under another name is
// refused, for one number under two names joins nobody. The stored columns of the number are taken over as they are, without decrypting. mayMakeContact is asked before the transaction, which holds the only connection it needs.
export async function contactForPerson(tx: ScopedTx, ctx: Ctx, entries: readonly PersonEntry[], mayMakeContact: boolean): Promise<{ id: string; fullName: string; isMade: boolean }> {
  const { name } = entries[0]!;
  const numbers = [...new Set(entries.flatMap(({ numberKey }) => numberKey ?? []))];
  if (numbers.length > 0) {
    const holders = await tx.contact.findMany({ where: { idNumberHash: { in: numbers }, deletedAt: null }, select: { id: true, fullName: true } });
    const [same, another] = holders.filter(({ fullName }) => isSameName(fullName, name));
    if (same && !another) return { ...same, isMade: false };
  }
  if (!mayMakeContact) throw new PermissionError("Neither entry of " + name + " has a contact, and you do not have permission to add one. Ask somebody who may add contacts.");
  const select = { identificationType: true, idNumberEncrypted: true, idNumberPrefix: true, idNumberHash: true, idNumberLast4: true, nationality: true, address: true } as const;
  const idsOf = (kind: string) => entries.flatMap(({ key }) => (key.startsWith(kind + ":") ? [key.slice(kind.length + 1)] : []));
  const rows = [...(await tx.companyOfficer.findMany({ where: { id: { in: idsOf("officer") } }, select })), ...(await tx.companyShareholder.findMany({ where: { id: { in: idsOf("shareholder") } }, select }))];
  const contactType = entries.some(({ kind }) => kind === "company") ? ("CORPORATE" as const) : ("INDIVIDUAL" as const);
  const nationality = rows.find((row) => row.nationality?.trim())?.nationality ?? undefined;
  const data = createContactSchema.parse({ contactType, fullName: name, nationality: nationality && (mapNationalityToCountry(nationality) ?? nationality), fullAddress: rows.find((row) => row.address?.trim())?.address ?? undefined });
  // Where the two are written differently nobody has said which is right, so the contact gets neither.
  const numbered = numbers.length === 1 ? rows.find((row) => idNumberKey(row) === numbers[0]) : undefined;
  const type = numbered?.identificationType ?? null;
  // A number without its type, or of a type this kind of contact can't have, stays on the post or holding alone.
  if (!numbered || !type || !idTypeApplies(contactType, type)) return { ...(await writeContactRow(tx, ctx, data)), isMade: true };
  const { idNumberEncrypted, idNumberPrefix, idNumberLast4, idNumberHash } = numbered;
  const taken = await tx.contact.findFirst({ where: { identificationType: type, idNumberHash }, select: { id: true } });
  if (taken) throw new ConflictError("Another contact has the ID number of " + name + ", under another name or in the recycle bin. Look at it in Contacts first.");
  return { ...(await writeContactRow(tx, ctx, data, { identificationType: type, idNumberEncrypted, idNumberPrefix, idNumberLast4, idNumberHash })), isMade: true };
}
