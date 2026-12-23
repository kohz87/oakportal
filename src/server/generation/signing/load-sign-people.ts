import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { groupSamePerson } from "@/lib/contacts/group-same-person";
import { NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { SignerSource } from "@/app/(staff)/documents/esigning/new/_lib/signer-source-types";
import { contactSignerSource } from "@/app/(staff)/documents/esigning/new/actions/contact-signer-source";
import { officerPersonSource } from "@/app/(staff)/documents/esigning/new/actions/officer-person-source";

export type SignPerson = { key: string; name: string; contactId: string | null; officerId: string | null };
// Somebody who signs: the person's keys in the documents, and what e-signing takes from their record.
export type SignPersonGroup = { people: SignPerson[]; source: Pick<SignerSource, "email" | "address" | "contactId" | "officerId"> & { posts: string } };

// The people the signature blocks of a company's documents name, one group for each person, with the email and the address e-signing itself would fill in for them
// (its own signer sources, and what this person may see). Someone who was typed in, or whose record is gone, has a name only.
export async function loadSignPeople(ctx: Ctx, companyId: string, named: readonly { key: string; name: string }[]): Promise<SignPersonGroup[]> {
  const db = getScopedDb(ctx);
  const idsOf = (kind: string) => named.flatMap(({ key }) => (key.startsWith(kind + ":") ? [key.slice(kind.length + 1)] : []));
  const [mayReadContacts, officers, holders] = await Promise.all([
    hasPermission(ctx, "contacts", "read"),
    db.companyOfficer.findMany({ where: { companyId, id: { in: idsOf("officer") } }, select: { id: true, name: true, role: true, address: true, contactId: true, identificationType: true, idNumberHash: true } }),
    db.companyShareholder.findMany({ where: { companyId, id: { in: idsOf("shareholder") } }, select: { id: true, contactId: true, idNumberHash: true } }),
  ]);
  const people = named.map(({ key, name }) => {
    const officer = officers.find(({ id }) => key === "officer:" + id) ?? null;
    const record = officer ?? holders.find(({ id }) => key === "shareholder:" + id) ?? null;
    return { key, name, officer, officerId: officer?.id ?? null, contactId: key.startsWith("contact:") ? key.slice("contact:".length) : (record?.contactId ?? null), idNumberHash: record?.idNumberHash ?? null };
  });
  return Promise.all(
    groupSamePerson(people).map(async (group): Promise<SignPersonGroup> => {
      const posts = group.flatMap(({ officer }) => officer ?? []);
      const contactId = group.find((one) => one.contactId !== null)?.contactId ?? null;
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
