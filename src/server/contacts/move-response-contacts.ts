import type { ScopedTx } from "@/lib/db/scoped-types";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { lockSubmissionMeta } from "@/server/forms/lock-submission-meta";
import { readRemovedLinks } from "@/server/forms/responses/read-removed-links";
import { resolveResponseLinks } from "@/server/forms/responses/resolve-response-links";

// Keeps the contact each form response shows (NF13) across a merge, and returns how many responses were linked to the master:
// - a response linked to a source is linked to the master;
// - a response that showed a source or the master shows the master afterwards: its removed-contact mark is dropped, and a
//   source shown through a decided intake item is stored on the response, because that item keeps the archived source;
// - a response that showed no contact because a source was removed remembers the master instead.
// Call inside the merge, before form links and pending intake items move and before the sources are archived.
export async function moveResponseContacts(tx: ScopedTx, masterId: string, sourceIds: readonly string[]): Promise<number> {
  const sources = [...sourceIds];
  const merged = [masterId, ...sources];
  const own = await tx.formSubmission.updateMany({ where: { contactId: { in: sources } }, data: { contactId: masterId } });

  const pointing = await tx.proposal.findMany({ where: { sourceKind: "FORM", contactId: { in: sources } }, select: { sourceRef: true } });
  const marked = await tx.formSubmission.findMany({
    where: { OR: merged.map((id) => ({ metadata: { path: ["removedLinks", "contact"], equals: id } })) },
    select: { id: true },
  });
  const ids = [...new Set([...pointing.flatMap((row) => (row.sourceRef ? [row.sourceRef] : [])), ...marked.map((row) => row.id)])];
  if (ids.length === 0) return own.count;

  // A response with its own link shows that, whatever is merged.
  const responses = await tx.formSubmission.findMany({
    where: { id: { in: ids }, contactId: null },
    select: { id: true, workspaceId: true, companyId: true, contactId: true, metadata: true },
  });
  const shown = await resolveResponseLinks(tx, responses);
  // Same order as resolveResponseLinks: the newest item with a live contact is the one shown.
  const proposals = await tx.proposal.findMany({
    where: { sourceKind: "FORM", sourceRef: { in: ids } },
    select: { sourceRef: true, contactId: true, status: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  const candidates = [...new Set(proposals.flatMap((row) => (row.contactId ? [row.contactId] : [])))];
  const contacts = await tx.contact.findMany({ where: { id: { in: candidates }, deletedAt: null }, select: { id: true } });
  const live = new Set(contacts.map((contact) => contact.id));

  const link: string[] = [];
  for (const response of responses) {
    const contact = shown.get(response.id)?.contactId ?? null;
    const removed = readRemovedLinks(response.metadata).contact;
    const shownMerged = contact !== null && merged.includes(contact);
    if (shownMerged && sources.includes(contact)) {
      const item = proposals.find((row) => row.sourceRef === response.id && row.contactId && live.has(row.contactId));
      // A pending item and a personal link move to the master themselves, and a later link in Intake must still show.
      if (item?.contactId === contact && item.status !== "PENDING") link.push(response.id);
    }
    if (!removed || !merged.includes(removed)) continue;
    // Someone else is shown: moving the mark onto the master would hide a later Intake link to the master.
    if (!shownMerged && (contact !== null || removed === masterId)) continue;
    await lockSubmissionMeta(tx as unknown as Parameters<typeof lockSubmissionMeta>[0], response.workspaceId, response.id, (current) => {
      const links = { ...asJsonRecord(current.removedLinks) };
      if (shownMerged) delete links.contact;
      else links.contact = masterId;
      return { removedLinks: links };
    });
  }
  if (link.length === 0) return own.count;
  const moved = await tx.formSubmission.updateMany({ where: { id: { in: link }, contactId: null }, data: { contactId: masterId } });
  return own.count + moved.count;
}
