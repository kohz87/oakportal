import type { ScopedTx } from "@/lib/db/scoped-types";

export type JoinDraft = { id: string; title: string };

// The draft envelopes of a company that were made since two entries were said to be one person, with that person as a signer: by the contact or by one of the posts.
export function listDraftsOfJoin(db: Pick<ScopedTx, "esigningEnvelope">, companyId: string, { contactId, officerIds }: { contactId: string; officerIds: string[] }, joinedAt: Date): Promise<JoinDraft[]> {
  const recipients = { some: { type: "SIGNER" as const, removedAt: null, OR: [{ contactId }, { officerId: { in: officerIds } }] } };
  return db.esigningEnvelope.findMany({ where: { companyId, status: "DRAFT", deletedAt: null, createdAt: { gte: joinedAt }, recipients }, orderBy: { createdAt: "asc" }, select: { id: true, title: true } });
}
