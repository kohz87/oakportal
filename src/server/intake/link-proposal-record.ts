import { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { countNoun } from "@/lib/labels/count-noun";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadCurrentValues } from "@/server/forms/load-current-values";
import { MAPPING_TARGET_KEYS, type MappingTarget } from "@/server/forms/mapping-targets";
import { toJsonOrDbNull } from "@/server/forms/to-json-or-db-null";
import { assertNotBeingFilledIn } from "./assert-not-being-filled-in";
import { assertPersonDecision } from "./assert-person-decision";
import { changesAfterRelink } from "./changes-after-relink";
import { loadPendingProposal } from "./load-pending-proposal";
import { settleStaleAutoClaim } from "./settle-stale-auto-claim";

// undefined keeps the current link; null clears it.
const linkProposalSchema = z.object({
  proposalId: z.string().trim().min(1).max(64),
  companyId: z.string().trim().min(1).max(64).nullish(),
  contactId: z.string().trim().min(1).max(64).nullish(),
});

// Links a pending intake item to a company and/or contact. Each mapped field's currentValue is recomputed from the new
// record, so the reviewer compares against what is actually on file. Fields that are not mapping targets keep theirs, as do fields an
// automation filled in on a side that does not change. On a side that does change, those go back to undecided (see changesAfterRelink).
export async function linkProposalRecord(ctx: Ctx, input: unknown) {
  const parsed = parseOrThrow(linkProposalSchema, input);
  await requirePermission(ctx, "intake", "approve");
  assertPersonDecision(ctx);
  await settleStaleAutoClaim(ctx, parsed.proposalId);
  const proposal = await loadPendingProposal(ctx, parsed.proposalId);
  const scoped = getScopedDb(ctx);
  const nextCompanyId = parsed.companyId === undefined ? proposal.companyId : parsed.companyId;
  const nextContactId = parsed.contactId === undefined ? proposal.contactId : parsed.contactId;
  const company = nextCompanyId
    ? await scoped.company.findFirst({ where: { id: nextCompanyId, deletedAt: null }, select: { id: true, name: true } })
    : null;
  if (nextCompanyId && !company) throw new NotFoundError("That company was not found.");
  const contact = nextContactId
    ? await scoped.contact.findFirst({ where: { id: nextContactId, deletedAt: null }, select: { id: true, fullName: true } })
    : null;
  if (nextContactId && !contact) throw new NotFoundError("That contact was not found.");

  const targetKeys = new Set<string>(MAPPING_TARGET_KEYS);
  const mapped = [...new Set(proposal.fields.map((field) => field.fieldKey).filter((key) => targetKeys.has(key)))] as MappingTarget[];
  const current = await loadCurrentValues(ctx, { companyId: nextCompanyId, contactId: nextContactId }, mapped);

  return scoped.$transaction(async (tx) => {
    // Lock the row first, then read the marks: an automation's claim or write may have landed since the read above.
    const locked = await tx.proposal.updateMany({ where: { id: proposal.id, status: "PENDING" }, data: { status: "PENDING" } });
    const fresh = await tx.proposal.findFirst({ where: { id: proposal.id }, select: { companyId: true, contactId: true, changes: true } });
    if (locked.count === 0 || !fresh) throw new ConflictError("This item was already decided.");
    if (fresh.companyId !== proposal.companyId || fresh.contactId !== proposal.contactId) {
      throw new ConflictError("This item changed while you were linking it. Reload it and try again.");
    }
    await assertNotBeingFilledIn(tx, fresh.changes);
    const sides = { contact: nextContactId !== fresh.contactId, company: nextCompanyId !== fresh.companyId };
    const marked = changesAfterRelink(fresh.changes, sides, proposal.fields);
    // What an automation filled in stays on the record the item was linked to before, so the item says so.
    const left = marked.released.size;
    const note = left > 0 ? "An automation had already filled in " + countNoun(left, "value") + " on the record this item was linked to before. Check that record." : undefined;
    await tx.proposal.update({
      where: { id: proposal.id },
      data: { companyId: nextCompanyId, contactId: nextContactId, changes: marked.changes, ...(note ? { note } : {}) },
    });
    for (const field of proposal.fields) {
      if (!targetKeys.has(field.fieldKey) || marked.filled.has(field.id)) continue;
      const value = current[field.fieldKey as MappingTarget] ?? null;
      const undecided = marked.released.has(field.id) ? { decision: "PENDING" as const, decidedAt: null } : {};
      await tx.proposalField.update({ where: { id: field.id }, data: { currentValue: toJsonOrDbNull(value), ...undecided } });
    }
    const title = proposal.title ?? "an intake item";
    await writeAudit(tx, ctx, {
      action: "INTAKE_LINKED",
      resource: "intake",
      resourceId: proposal.id,
      summary: "Linked " + title + " to " + (company?.name ?? "no company") + " and " + (contact?.fullName ?? "no contact"),
      proposalId: proposal.id,
      after: { companyId: nextCompanyId, contactId: nextContactId },
    });
    return { proposalId: proposal.id, companyId: nextCompanyId, contactId: nextContactId };
  });
}
