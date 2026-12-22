import { writeAudit } from "@/lib/audit/write-audit";
import { assertAutomationCtx } from "@/lib/ctx/assert-automation-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { holdStepClaim, type StepClaim } from "@/server/automations/run/hold-step-claim";
import { loadCurrentValues } from "@/server/forms/load-current-values";
import { MAPPING_TARGET_KEYS, type MappingTarget } from "@/server/forms/mapping-targets";
import { toInputJson } from "@/server/forms/to-input-json";
import { toJsonOrDbNull } from "@/server/forms/to-json-or-db-null";
import { asRecord } from "./as-record";
import { hasPersonDecision } from "./has-person-decision";
import { LINK_MARKERS } from "./read-link-marker";

export interface LinkForAutomationInput {
  proposalId: string;
  // The response or signing the item is about. The item must be from it (its sourceRef).
  subjectId: string;
  // The step's effect key. It is written on the item, so a retry knows its own link from a person's.
  effectKey: string;
  // The automation's name, kept on the item so intake can say which one linked it.
  automationName: string;
  contactId: string | null;
  companyId: string | null;
  claim: StepClaim;
}

// "linked": this call set a link. "kept": nothing to set, or the links were already there. "taken": a different record is already linked,
// so that side stays as it is. "decided": a person has decided the item or one of its fields, so nothing changes.
export type LinkOutcome = "linked" | "kept" | "taken" | "decided";

export interface LinkForAutomationResult {
  outcome: LinkOutcome;
  // The contact on the item after this call, whoever set it.
  contactId: string | null;
  // True when the item already had a different company from the one matched, which was left as it is.
  companyTaken: boolean;
}

// Links a PENDING intake item to the contact and company one step matched. It only fills links that are empty, and only for the item of
// this response or signing. Each link this step sets is marked with its effect key (see readLinkMarker), so a link a person or the form
// made never counts as the automation's. A different contact already on the item changes nothing; a different company leaves the company
// but still links a free contact. The write and its audit entry run in one transaction that holds the step's claim, so a retry after a
// crash finds the link already there and writes nothing again. Current values of mapped fields are recomputed, as a person's link does.
export async function linkProposalForAutomation(ctx: Ctx, input: LinkForAutomationInput): Promise<LinkForAutomationResult> {
  assertAutomationCtx(ctx);
  await requirePermission(ctx, "intake", "approve");
  const scoped = getScopedDb(ctx);
  const proposal = await scoped.proposal.findFirst({ where: { id: input.proposalId } });
  if (!proposal) throw new NotFoundError("This item was not found.");
  if (proposal.sourceRef !== input.subjectId) throw new PermissionError("This item is not from this response or signing.");
  const fields = await scoped.proposalField.findMany({ where: { proposalId: proposal.id }, orderBy: { id: "asc" } });
  if (proposal.status !== "PENDING" || hasPersonDecision(fields, proposal.changes)) return { outcome: "decided", contactId: proposal.contactId, companyTaken: false };

  const contactTaken = proposal.contactId !== null && input.contactId !== null && proposal.contactId !== input.contactId;
  const companyTaken = proposal.companyId !== null && input.companyId !== null && proposal.companyId !== input.companyId;
  // A side a person has changed is theirs, also when they cleared it.
  const byPerson = asRecord(asRecord(proposal.changes)?.linkChangedByPerson);
  const contactCleared = byPerson?.contact === true && proposal.contactId === null && input.contactId !== null;
  // A different contact means the match (and a company that came from it) is about somebody else.
  if (contactTaken || contactCleared) return { outcome: "taken", contactId: proposal.contactId, companyTaken };

  const setContact = proposal.contactId === null && input.contactId !== null;
  const setCompany = proposal.companyId === null && input.companyId !== null && byPerson?.company !== true;
  if (!setContact && !setCompany) return { outcome: companyTaken ? "taken" : "kept", contactId: proposal.contactId, companyTaken };

  const nextContactId = proposal.contactId ?? input.contactId;
  const nextCompanyId = setCompany ? input.companyId : proposal.companyId;
  const mapped = [...new Set(fields.map((field) => field.fieldKey).filter((key) => (MAPPING_TARGET_KEYS as readonly string[]).includes(key)))] as MappingTarget[];
  const current = await loadCurrentValues(ctx, { companyId: nextCompanyId, contactId: nextContactId }, mapped);
  const contactName = nextContactId ? ((await scoped.contact.findFirst({ where: { id: nextContactId }, select: { fullName: true } }))?.fullName ?? null) : null;
  const companyName = nextCompanyId ? ((await scoped.company.findFirst({ where: { id: nextCompanyId }, select: { name: true } }))?.name ?? null) : null;

  await scoped.$transaction(async (tx) => {
    await holdStepClaim(tx, input.claim);
    const claimed = await tx.proposal.updateMany({
      where: { id: proposal.id, status: "PENDING", contactId: proposal.contactId, companyId: proposal.companyId },
      data: { contactId: nextContactId, companyId: nextCompanyId },
    });
    if (claimed.count === 0) throw new ConflictError("This item changed while it was being linked. Try again.");
    // Read after the row is locked, so a mark saved since the read above is kept.
    const fresh = await tx.proposal.findFirst({ where: { id: proposal.id }, select: { changes: true } });
    const decided = await tx.proposalField.findMany({ where: { proposalId: proposal.id }, select: { id: true, decision: true } });
    // A person can decide a field without changing a link; the next try then finds the item decided and links nothing.
    if (hasPersonDecision(decided, fresh?.changes)) throw new ConflictError("A person decided this item while it was being linked.");
    await tx.proposal.update({
      where: { id: proposal.id },
      data: {
        changes: toInputJson({
          ...(asRecord(fresh?.changes) ?? {}),
          ...(setContact ? { [LINK_MARKERS.contact]: input.effectKey } : {}),
          ...(setCompany ? { [LINK_MARKERS.company]: input.effectKey } : {}),
          linkedByAutomationName: input.automationName,
        }),
      },
    });
    for (const field of fields) {
      if (!(MAPPING_TARGET_KEYS as readonly string[]).includes(field.fieldKey)) continue;
      const value = current[field.fieldKey as MappingTarget] ?? null;
      await tx.proposalField.update({ where: { id: field.id }, data: { currentValue: toJsonOrDbNull(value) } });
    }
    await writeAudit(tx, ctx, {
      action: "INTAKE_LINKED",
      resource: "intake",
      resourceId: proposal.id,
      summary: "Linked " + (proposal.title ?? "an intake item") + " to " + (companyName ?? "no company") + " and " + (contactName ?? "no contact") + " (automation)",
      proposalId: proposal.id,
      after: { companyId: nextCompanyId, contactId: nextContactId },
    });
  });
  return { outcome: "linked", contactId: nextContactId, companyTaken };
}
