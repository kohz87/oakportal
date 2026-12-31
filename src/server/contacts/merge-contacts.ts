import type { CompanyContact, Contact } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { comparableValue } from "./comparable-value";
import { contactFingerprint } from "./contact-fingerprint";
import { linkKey } from "./link-key";
import { mergeContactDetails } from "./merge-contact-details";
import { mergeContactIdNumber } from "./merge-contact-id-number";
import { guardContactRows } from "./merge-contacts-guard-rows";
import { assertNoIdNumberMoves } from "./merge-contacts-id-guard";
import { mergeContactsVersion } from "./merge-contacts-version";
import { mergeContactReferences } from "./merge-contact-references";
import { rethrowUniqueConflict } from "./rethrow-unique-conflict";
import { mergeContactsSchema } from "./schemas";
import { snapshotOf } from "./snapshot-of";

// Merges source contacts into a master in one transaction (needs contacts:delete, as sources are archived).
// Company links, live details, officer and shareholder positions, charges and notes move to the master; a link or
// detail the master already has is folded in (not duplicated). An ID number the master lacks moves to it, and the
// sources' ID columns are cleared. Sources are soft-deleted (deletedAt).
// The idempotencyKey makes a repeated call return the first result instead of merging again.
// options.expectedVersion (from mergeContactsVersion) is checked inside the transaction and refuses a stale merge.
// options.moveIdNumber: false (merges an agent proposed) refuses when an ID number would move, and never moves one.
export async function mergeContacts(ctx: Ctx, input: unknown, options: { expectedVersion?: string; moveIdNumber?: boolean } = {}) {
  await requirePermission(ctx, "contacts", "delete");
  const data = parseOrThrow(mergeContactsSchema, input);
  const approverId = ctx.userId;
  if (!approverId) throw new PermissionError("Sign in to merge contacts.");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const earlier = await tx.contactMergeOperation.findFirst({ where: { idempotencyKey: data.idempotencyKey } });
    if (earlier) {
      return {
        operationId: earlier.id,
        masterContactId: earlier.masterContactId,
        sourceContactIds: earlier.sourceContactIds,
        alreadyApplied: true,
      };
    }
    const allIds = [data.masterContactId, ...data.sourceContactIds];
    const contacts = await tx.contact.findMany({ where: { id: { in: allIds }, deletedAt: null } });
    const byId = new Map(contacts.map((c) => [c.id, c]));
    const master = byId.get(data.masterContactId);
    if (!master) throw new NotFoundError("Master contact not found.");
    const sources: Contact[] = [];
    for (const id of data.sourceContactIds) {
      const row = byId.get(id);
      if (!row) throw new NotFoundError("A source contact was not found.");
      sources.push(row);
    }

    if (options.expectedVersion !== undefined && options.expectedVersion !== (await mergeContactsVersion(tx, allIds))) {
      throw new ConflictError("A contact changed after the proposal was made. Propose the merge again.");
    }
    if (options.moveIdNumber === false) assertNoIdNumberMoves(master, sources);
    await guardContactRows(tx, [master, ...sources]);

    const details = await tx.contactDetail.findMany({
      where: { contactId: { in: allIds }, deletedAt: null, detailType: { in: ["EMAIL", "PHONE"] } },
      select: { contactId: true, detailType: true, value: true },
    });
    const fingerprintFor = (contact: Contact) =>
      contactFingerprint(
        contact,
        details.filter((d) => d.contactId === contact.id).map((d) => comparableValue(d.detailType, d.value)),
      );
    const fingerprints = {
      master: fingerprintFor(master),
      sources: Object.fromEntries(sources.map((s) => [s.id, fingerprintFor(s)])),
    };

    const links = await tx.companyContact.findMany({ where: { contactId: { in: allIds } } });
    const masterLinks = new Map<string, CompanyContact>();
    for (const link of links) if (link.contactId === master.id) masterLinks.set(linkKey(link), link);
    let linksMoved = 0;
    let linksFolded = 0;
    for (const link of links.filter((l) => l.contactId !== master.id)) {
      const key = linkKey(link);
      const target = masterLinks.get(key);
      if (!target) {
        await tx.companyContact.update({ where: { id: link.id }, data: { contactId: master.id } });
        masterLinks.set(key, { ...link, contactId: master.id });
        linksMoved++;
        continue;
      }
      if (!link.deletedAt) {
        // The surviving link takes both flags from the folded one, so a company never loses its primary or point of contact.
        const isPrimary = target.isPrimary || link.isPrimary;
        const isPoc = target.isPoc || link.isPoc;
        if (target.deletedAt || isPrimary !== target.isPrimary || isPoc !== target.isPoc) {
          await tx.companyContact.update({ where: { id: target.id }, data: { deletedAt: null, isPrimary, isPoc } });
          masterLinks.set(key, { ...target, deletedAt: null, isPrimary, isPoc });
        }
      }
      if (!link.deletedAt) await tx.companyContact.update({ where: { id: link.id }, data: { deletedAt: new Date() } });
      linksFolded++;
    }

    const detailMoves = await mergeContactDetails(tx, master.id, data.sourceContactIds);
    const references = await mergeContactReferences(tx, master.id, data.sourceContactIds);
    const idNumberMoved = await mergeContactIdNumber(tx, master, sources);
    await tx.contact.updateMany({
      where: { id: { in: data.sourceContactIds } },
      data: { deletedAt: new Date(), isActive: false },
    });

    const movedRecordCounts = {
      companyLinks: linksMoved,
      companyLinksFolded: linksFolded,
      contactDetails: detailMoves.moved,
      contactDetailsFolded: detailMoves.folded,
      companyOfficers: references.officers,
      companyShareholders: references.shareholders,
      companyCharges: references.charges,
      noteTabs: references.notes,
      contactFormLinks: references.formLinks,
      formResponses: references.formResponses,
      pendingProposals: references.proposals,
      requestRecipients: references.requestRecipients,
      documentLinks: references.documentLinks,
      pinnedSigners: references.pinnedSigners,
      screenings: references.screenings,
      idNumber: idNumberMoved ? 1 : 0,
    };
    const operation = await tx.contactMergeOperation.create({
      data: {
        workspaceId: ctx.workspaceId,
        idempotencyKey: data.idempotencyKey,
        masterContactId: master.id,
        masterSnapshot: snapshotOf(master),
        sourceContactIds: data.sourceContactIds,
        sourceSnapshots: sources.map(snapshotOf),
        fingerprints,
        fieldDecisions: {},
        movedRecordCounts,
        matchingReasons: data.matchingReasons,
        approvedById: approverId,
      },
    });
    await writeAudit(tx, ctx, {
      action: "CONTACT_MERGED",
      resource: "contacts",
      resourceId: master.id,
      summary: "Merged " + sources.length + " contact(s) into " + master.fullName,
      after: { operationId: operation.id, sourceContactIds: data.sourceContactIds, movedRecordCounts },
    });
    return {
      operationId: operation.id,
      masterContactId: master.id,
      sourceContactIds: data.sourceContactIds,
      movedRecordCounts,
      alreadyApplied: false,
    };
  }).catch((err) => rethrowUniqueConflict(err, "This merge was already applied or is being applied."));
}
