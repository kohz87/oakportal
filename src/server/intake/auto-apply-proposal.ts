import { assertAutomationCtx } from "@/lib/ctx/assert-automation-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { holdStepClaim, type StepClaim } from "@/server/automations/run/hold-step-claim";
import { assertAutoApplyAllowed } from "./assert-auto-apply-allowed";
import { AUTO_APPLY_KEYS, type AutoApplyMode } from "./auto-apply-keys";
import { companyProfileApplier } from "./appliers/company-profile-applier";
import { contactApplier } from "./appliers/contact-applier";
import type { FieldForApply, IntakeApplier } from "./appliers/intake-applier";
import { loadLiveFieldValues } from "./appliers/load-live-field-values";
import { sameLiveValue } from "./appliers/same-live-value";
import { claimAutoApply } from "./claim-auto-apply";
import { ownedSides } from "./owned-sides";
import { readAutoApplyMarks } from "./read-auto-apply-marks";
import { settleAutoApply } from "./settle-auto-apply";
import { settleStaleAutoClaim } from "./settle-stale-auto-claim";

export interface AutoApplyInput {
  proposalId: string;
  mode: AutoApplyMode;
  // The step's effect key: only a link this step set itself (see ownedSides) may be filled in.
  effectKey: string;
  claim: StepClaim;
  // True when the step takes the company from the contact (see ownedSides).
  companyFollowsContact?: boolean;
}

// Fills the blank allowlisted fields of an intake item without a person. Contact fields only when this step linked the contact, company
// fields only when it linked the company. The fields are claimed first (see claimAutoApply), then written by the two appliers named here,
// each in one transaction that holds the step, locks the record and checks the values again, then settled. A field whose value is not blank stays with a person. A field claimed
// by this step's earlier try that stopped part-way is written again if still blank, counted if the record already holds it, and else
// released. A claim another step left is first settled as a person's open settles it (marks only), never taken over.
// Returns the keys on the record because of this automation after this call.
export async function autoApplyProposal(ctx: Ctx, input: AutoApplyInput): Promise<string[]> {
  assertAutomationCtx(ctx);
  if (input.mode !== "fill_blank") return [];
  // It leaves a live claim alone, this step's own from an earlier try included.
  await settleStaleAutoClaim(ctx, input.proposalId);
  const scoped = getScopedDb(ctx);
  const proposal = await scoped.proposal.findFirst({ where: { id: input.proposalId } });
  if (!proposal || proposal.status !== "PENDING") return [];
  const left = readAutoApplyMarks(proposal.changes).claim;
  const earlier = new Set(left?.stepRunId === input.claim.stepRunId ? left.fieldIds : []);
  const fields = await scoped.proposalField.findMany({ where: { proposalId: proposal.id }, orderBy: { id: "asc" } });
  const open = fields.filter((field) => field.decision === "PENDING" || earlier.has(field.id));
  const candidates = open.filter((field) => AUTO_APPLY_KEYS.includes(field.fieldKey));
  if (candidates.length === 0) return [];
  const links = { companyId: proposal.companyId, contactId: proposal.contactId };
  const live = await loadLiveFieldValues(ctx, links, candidates.map((field) => field.fieldKey));
  const companyFollowsContact = input.companyFollowsContact === true;
  const own = ownedSides(proposal.changes, input.effectKey, companyFollowsContact);

  const toWrite: FieldForApply[] = [];
  const already: FieldForApply[] = [];
  for (const field of candidates) {
    if (!(field.fieldKey in live)) continue;
    // The live value read here is what the applier compares with; it is the shape intake stores, so the cast is only for the type.
    const row = { id: field.id, fieldKey: field.fieldKey, incomingValue: field.incomingValue, currentValue: live[field.fieldKey] as FieldForApply["currentValue"], label: field.label };
    if (earlier.has(field.id) && sameLiveValue(field.incomingValue, live[field.fieldKey])) {
      already.push(row);
      continue;
    }
    try {
      const side = field.fieldKey.startsWith("contact.") ? own.contact : own.company;
      assertAutoApplyAllowed({ fieldKey: field.fieldKey, currentValue: live[field.fieldKey], mode: input.mode, madeOrLinkedByRun: side });
    } catch {
      continue;
    }
    toWrite.push(row);
  }

  const wanted = [...toWrite, ...already].map((field) => field.id);
  if (wanted.length === 0 && earlier.size === 0) return [];
  const held = await claimAutoApply(ctx, { claim: input.claim, proposalId: proposal.id, fieldIds: wanted, links, effectKey: input.effectKey, companyFollowsContact });
  if (!held) return [];

  const written = already.filter((field) => held.has(field.id));
  const settle = () => {
    const done = new Set(written.map((field) => field.id));
    const released = [...new Set([...earlier, ...held])].filter((id) => !done.has(id));
    return settleAutoApply(ctx, { claim: input.claim, proposalId: proposal.id, links, written, released });
  };
  const groups: [FieldForApply[], IntakeApplier][] = [
    [toWrite.filter((field) => held.has(field.id) && field.fieldKey.startsWith("contact.")), contactApplier],
    [toWrite.filter((field) => held.has(field.id) && field.fieldKey.startsWith("company.")), companyProfileApplier],
  ];
  try {
    for (const [group, applier] of groups) {
      if (group.length === 0) continue;
      await applier.apply(ctx, proposal, group, { hold: (tx) => holdStepClaim(tx, input.claim) });
      written.push(...group);
    }
  } catch (err) {
    // Hand back what was not written. If the step is no longer held this fails too, and the first error is the one that matters.
    await settle().catch(() => undefined);
    throw err;
  }
  if ((await settle()) === "lost") throw new ConflictError("This item changed while it was being filled in, so nothing on it was marked.");
  return written.map((field) => field.fieldKey);
}
