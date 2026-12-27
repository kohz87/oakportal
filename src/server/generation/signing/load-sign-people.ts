import { groupSamePerson } from "@/lib/contacts/group-same-person";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { SignerSource } from "@/app/(staff)/documents/esigning/new/_lib/signer-source-types";
import { contactSignerSource } from "@/app/(staff)/documents/esigning/new/actions/contact-signer-source";
import { officerPersonSource } from "@/app/(staff)/documents/esigning/new/actions/officer-person-source";
import { loadKeyOwners } from "./load-key-owners";
import { loadKeysInDoubt } from "./load-keys-in-doubt";

export type SignPerson = { key: string; name: string; contactId: string | null; officerId: string | null };
// Somebody who signs: the person's keys in the documents, and what e-signing takes from their record.
export type SignPersonGroup = { people: SignPerson[]; source: Pick<SignerSource, "email" | "address" | "contactId" | "officerId"> & { posts: string } };

// The people the signature blocks of a company's documents name, one group for each person (groupSamePerson: by contact or ID number, never by name), with the email and the address e-signing itself would fill in for them
// (its own signer sources, and what this person may see). Someone who was typed in, or whose record is gone, has a name only; so has a key of before that now means two people (records, loadKeysInDoubt): e-signing asks who
// that is.
export async function loadSignPeople(ctx: Ctx, companyId: string, named: readonly { key: string; name: string }[], records: ReadonlyMap<string, readonly string[]> = new Map()): Promise<SignPersonGroup[]> {
  const db = getScopedDb(ctx);
  const keys = named.map(({ key }) => key);
  const officerIds = keys.flatMap((key) => (key.startsWith("officer:") ? [key.slice("officer:".length)] : []));
  const [mayReadContacts, officers, owners, doubted] = await Promise.all([
    hasPermission(ctx, "contacts", "read"),
    db.companyOfficer.findMany({ where: { companyId, id: { in: officerIds } }, select: { id: true, name: true, role: true, address: true, contactId: true, identificationType: true } }),
    loadKeyOwners(db, keys, companyId),
    loadKeysInDoubt(db, records),
  ]);
  const people = named.map(({ key, name }) => {
    const officer = officers.find(({ id }) => key === "officer:" + id) ?? null;
    const { contactId, numberKey, contactName, contactNumberKey } = owners.find((one) => one.key === key)!;
    return { key, name, officer, officerId: officer?.id ?? null, contactId, numberKey, contactName, contactNumberKey };
  });
  const known = people.filter(({ key }) => !doubted.has(key));
  const asked = people.filter(({ key }) => doubted.has(key)).map((one) => [{ ...one, officer: null, officerId: null, contactId: null }]);
  const groups = [...groupSamePerson(known), ...asked].sort((a, b) => keys.indexOf(a[0]!.key) - keys.indexOf(b[0]!.key));
  return Promise.all(
    groups.map(async (group): Promise<SignPersonGroup> => {
      const contactId = group.find((one) => one.contactId !== null)?.contactId ?? null;
      // A post that is the contact's by its ID number has their email too.
      const posts = group.flatMap(({ officer }) => (officer ? [{ ...officer, contactId: officer.contactId ?? contactId }] : []));
      const contact = () =>
        contactId === null || !mayReadContacts
          ? null
          : contactSignerSource(ctx, contactId, companyId).catch((err: unknown) => {
              // Archived since: they sign with their name alone.
              if (err instanceof NotFoundError) return undefined;
              throw err;
            });
      const source = posts.length > 0 ? await officerPersonSource(ctx, posts, mayReadContacts, companyId) : await contact();
      return {
        people: group.map(({ key, name, contactId: own, officerId }) => ({ key, name, contactId: own, officerId })),
        source: source
          ? { email: source.email, address: source.address, contactId: source.contactId, officerId: source.officerId, posts: source.posts ?? "" }
          : { email: "", address: "", contactId: source === undefined ? null : contactId, officerId: null, posts: "" },
      };
    }),
  );
}
