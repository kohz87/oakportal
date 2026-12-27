import type { ScopedTx } from "@/lib/db/scoped-types";
import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { loadKeyOwners } from "@/server/generation/signing/load-key-owners";
import { loadKeysInDoubt } from "@/server/generation/signing/load-keys-in-doubt";
import { matchSigners } from "./match-signers";
import { readSignerKeys } from "./read-signer-keys";

type Db = Pick<ScopedTx, "esigningEnvelope" | "esigningEnvelopeRecipient" | "companyOfficer" | "companyShareholder" | "contact">;

// The signer of the envelope for each person of a document's signature blocks, by the person's key (personRecordKey); see matchSigners. records: what its keys were read from (recordsOfKeys); one that now means two people is only the
// signer's who was noted for it.
export async function loadSignerMatches(db: Db, envelopeId: string, { anchors, records }: { anchors: readonly SignAnchor[]; records: ReadonlyMap<string, readonly string[]> }): Promise<Map<string, string>> {
  const keys = [...new Set(anchors.flatMap(({ person }) => (person ? [personRecordKey(person.key)] : [])))];
  if (keys.length === 0) return new Map();
  const [{ metadata }, signers, doubted] = await Promise.all([
    db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId }, select: { metadata: true } }),
    db.esigningEnvelopeRecipient.findMany({ where: { envelopeId, type: "SIGNER", removedAt: null }, select: { id: true, name: true, contactId: true, officerId: true } }),
    loadKeysInDoubt(db, records),
  ]);
  const recordOf = ({ contactId, officerId }: (typeof signers)[number]) => (officerId ? "officer:" + officerId : contactId ? "contact:" + contactId : null);
  const owners = await loadKeyOwners(db, [...keys, ...signers.flatMap((signer) => recordOf(signer) ?? []), ...signers.flatMap(({ contactId }) => (contactId ? ["contact:" + contactId] : []))]);
  const ownerOf = (key: string | null) => owners.find((one) => one.key === key);
  const people = keys.map((key) => (doubted.has(key) ? { key, officerId: null, contactId: null, name: "", numberKey: null } : { ...ownerOf(key)!, officerId: key.startsWith("officer:") ? key.slice("officer:".length) : null }));
  return matchSigners(
    people,
    signers.map((signer) => {
      const post = ownerOf(recordOf(signer));
      const contactId = signer.contactId ?? post?.contactId ?? null;
      const contact = ownerOf("contact:" + contactId) ?? post;
      return { id: signer.id, officerId: signer.officerId, name: post?.name || signer.name, contactId, numberKey: post?.numberKey ?? null, contactName: contact?.contactName ?? null, contactNumberKey: contact?.contactNumberKey ?? null, keys: readSignerKeys(metadata, signer) };
    }),
  );
}
