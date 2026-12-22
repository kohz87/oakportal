import type { ScopedTx } from "@/lib/db/scoped-types";
import type { ResponseLinks } from "./lock-response-link";
import { readRemovedLinks } from "./read-removed-links";

export type StoredResponseLinks = ResponseLinks & { id: string; metadata: unknown };

// The company and contact each response shows (NF13): its own link, else the intake item's, else (contact only) the contact
// whose personal link it came through. An archived contact is not fallen back to. The record the person removed is not shown;
// a different one linked in Intake later is. Removing the intake item's contact does not bring up the personal link's contact
// in its place. The search box follows the same company and contact rules in SQL (searchFilterSql, contactSearchSql).
// Takes the client, so the contact merge applies the same rule inside its transaction.
export async function resolveResponseLinks(
  db: Pick<ScopedTx, "proposal" | "contactFormLink" | "contact">,
  rows: readonly StoredResponseLinks[],
): Promise<Map<string, ResponseLinks>> {
  const ids = rows.filter((row) => !row.companyId || !row.contactId).map((row) => row.id);
  const [proposals, formLinks] =
    ids.length === 0
      ? [[], []]
      : await Promise.all([
          db.proposal.findMany({
            where: { sourceKind: "FORM", sourceRef: { in: ids } },
            select: { sourceRef: true, companyId: true, contactId: true },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          }),
          db.contactFormLink.findMany({
            where: { submissionId: { in: ids }, unlinkedAt: null },
            select: { submissionId: true, contactId: true },
            orderBy: [{ linkedAt: "desc" }, { id: "desc" }],
          }),
        ]);
  const candidates = [...new Set([...proposals.flatMap((row) => (row.contactId ? [row.contactId] : [])), ...formLinks.map((row) => row.contactId)])];
  const contacts = candidates.length === 0 ? [] : await db.contact.findMany({ where: { id: { in: candidates }, deletedAt: null }, select: { id: true } });
  const live = new Set(contacts.map((contact) => contact.id));
  return new Map(
    rows.map((row) => {
      const removed = readRemovedLinks(row.metadata);
      const own = proposals.filter((proposal) => proposal.sourceRef === row.id);
      const intakeContact = own.find((proposal) => proposal.contactId && live.has(proposal.contactId))?.contactId;
      const personalContact = formLinks.find((link) => link.submissionId === row.id && live.has(link.contactId))?.contactId;
      const company = own.find((proposal) => proposal.companyId)?.companyId ?? null;
      const contact = intakeContact ?? personalContact ?? null;
      return [
        row.id,
        {
          companyId: row.companyId ?? (company === removed.company ? null : company),
          contactId: row.contactId ?? (contact === removed.contact ? null : contact),
        },
      ];
    }),
  );
}
