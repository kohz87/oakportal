import type { ScopedTx } from "@/lib/db/scoped-types";
import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { matchSigners } from "./match-signers";

type Db = Pick<ScopedTx, "esigningEnvelopeRecipient" | "companyOfficer" | "companyShareholder">;

// The signer of the envelope for each person of the given signature blocks, by the person's key (personRecordKey); see matchSigners.
export async function loadSignerMatches(db: Db, envelopeId: string, anchors: readonly SignAnchor[]): Promise<Map<string, string>> {
  const names = new Map(anchors.flatMap(({ person }) => (person ? [[personRecordKey(person.key), person.name] as const] : [])));
  if (names.size === 0) return new Map();
  const signers = await db.esigningEnvelopeRecipient.findMany({
    where: { envelopeId, type: "SIGNER", removedAt: null },
    select: { id: true, name: true, contactId: true, officerId: true },
  });
  const idsOf = (kind: string) => [...names.keys()].flatMap((key) => (key.startsWith(kind + ":") ? [key.slice(kind.length + 1)] : []));
  const officerIds = [...new Set([...idsOf("officer"), ...signers.flatMap((signer) => signer.officerId ?? [])])];
  const [officers, holders] = await Promise.all([
    db.companyOfficer.findMany({ where: { id: { in: officerIds } }, select: { id: true, contactId: true } }),
    db.companyShareholder.findMany({ where: { id: { in: idsOf("shareholder") } }, select: { id: true, contactId: true } }),
  ]);
  const contactOf = new Map([...officers.map((row) => ["officer:" + row.id, row.contactId] as const), ...holders.map((row) => ["shareholder:" + row.id, row.contactId] as const)]);
  const people = [...names].map(([key, name]) => ({
    key,
    name,
    contactId: key.startsWith("contact:") ? key.slice("contact:".length) : (contactOf.get(key) ?? null),
    officerId: key.startsWith("officer:") ? key.slice("officer:".length) : null,
  }));
  return matchSigners(people, signers.map((signer) => ({ ...signer, contactId: signer.contactId ?? contactOf.get("officer:" + signer.officerId) ?? null })));
}
