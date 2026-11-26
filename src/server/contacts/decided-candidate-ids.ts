import type { getScopedDb } from "@/lib/db/scoped";
import { comparableValue } from "./comparable-value";
import { hideDecidedCandidates } from "./hide-decided-candidates";
import { identityFingerprint } from "./identity-fingerprint";

// Ids of candidates the person already ruled out ("NOT_DUPLICATE") with the subject, while both records are
// unchanged. Fingerprints are computed with identityFingerprint, the same function the decision stored.
export async function decidedCandidateIds(
  db: ReturnType<typeof getScopedDb>,
  subjectId: string,
  candidateIds: string[],
): Promise<Set<string>> {
  if (candidateIds.length === 0) return new Set();
  const decisions = await db.contactDuplicateDecision.findMany({
    where: {
      decision: "NOT_DUPLICATE",
      OR: [
        { leftContactId: subjectId, rightContactId: { in: candidateIds } },
        { rightContactId: subjectId, leftContactId: { in: candidateIds } },
      ],
    },
    select: { leftContactId: true, rightContactId: true, decision: true, leftFingerprint: true, rightFingerprint: true },
  });
  if (decisions.length === 0) return new Set();
  const ids = [subjectId, ...candidateIds];
  const [contacts, details] = await Promise.all([
    db.contact.findMany({ where: { id: { in: ids } }, select: { id: true, canonicalName: true, idNumberHash: true } }),
    db.contactDetail.findMany({
      where: { contactId: { in: ids }, deletedAt: null, detailType: { in: ["EMAIL", "PHONE"] } },
      select: { contactId: true, detailType: true, value: true },
    }),
  ]);
  const fingerprints: Record<string, string> = {};
  for (const contact of contacts) {
    const values = details
      .filter((detail) => detail.contactId === contact.id)
      .map((detail) => comparableValue(detail.detailType, detail.value));
    fingerprints[contact.id] = identityFingerprint(contact.canonicalName, contact.idNumberHash, values);
  }
  const open = new Set(
    hideDecidedCandidates(subjectId, candidateIds.map((contactId) => ({ contactId })), decisions, fingerprints).map((c) => c.contactId),
  );
  return new Set(candidateIds.filter((id) => !open.has(id)));
}
