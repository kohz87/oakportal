import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { autoApplyProposal } from "@/server/intake/auto-apply-proposal";
import { idForEffect } from "../../run/id-for-effect";
import type { AutomationActionInput, AutomationActionOutput } from "../action-adapter";
import { buildCompanyUpdateFields } from "./build-company-update-fields";
import { createAutomationProposal } from "./create-automation-proposal";
import { isDecidedProposal } from "./is-decided-proposal";
import { loadAutomationName } from "./load-automation-name";
import { proposalOutputKind } from "./proposal-output-kind";
import { companyUpdateConfigSchema } from "./records-config-schemas";
import { assertStepAuthority } from "./assert-step-authority";

// PROPOSE_COMPANY_UPDATE (DESIGN 3.9). For a completed signing, proposes new values for the envelope's company from the sources the settings
// name, as one intake item. The company is the envelope's own; with none, the step needs attention. A person accepts each change, unless
// the settings allow blank fields to be filled in automatically.
export async function runProposeCompanyStep(input: AutomationActionInput): Promise<AutomationActionOutput> {
  const parsed = companyUpdateConfigSchema.safeParse(input.config ?? {});
  if (!parsed.success) throw new ValidationError("These settings are not valid. Edit the step and save it again.");
  if (input.subject.trigger !== "ENVELOPE_COMPLETED") {
    throw new ValidationError("Suggest company changes only works when a signing is completed.");
  }
  const { ctx, claim, effectKey } = input;
  await assertStepAuthority(ctx, "PROPOSE_COMPANY_UPDATE", parsed.data);
  const envelopeId = input.subject.id;
  const envelope = await getScopedDb(ctx).esigningEnvelope.findFirst({
    where: { id: envelopeId },
    select: { id: true, title: true, companyId: true, completedAt: true },
  });
  if (!envelope) throw new NotFoundError("The signing no longer exists.");
  // A company in the recycle bin counts as none: nothing could be applied to it.
  const company = envelope.companyId
    ? await getScopedDb(ctx).company.findFirst({ where: { id: envelope.companyId, deletedAt: null }, select: { id: true } })
    : null;
  if (!envelope.companyId || !company) {
    throw new ValidationError("This signing has no company, so no company change was suggested. Add the signing to a company, or remove this step.");
  }
  // A retry works on the item it made: what it already filled in would no longer give a row.
  const made = await getScopedDb(ctx).proposal.findFirst({ where: { id: idForEffect(effectKey, "proposal") } });
  if (made && (await isDecidedProposal(ctx, made))) return { outputKind: await proposalOutputKind(ctx, made.id), outputRef: made.id };
  let proposalId = made?.id;
  if (!proposalId) {
    const rows = await buildCompanyUpdateFields(ctx, {
      settings: parsed.data.fields,
      companyId: envelope.companyId,
      envelopeId,
      completedAt: envelope.completedAt,
    });
    if (rows.length === 0) return { outputKind: "none", outputRef: envelopeId };
    proposalId = await createAutomationProposal(ctx, {
      automationName: await loadAutomationName(ctx, input.automationId),
      effectKey,
      claim,
      subjectId: envelopeId,
      resource: "companies",
      title: "Signing completed: " + envelope.title,
      companyId: envelope.companyId,
      contactId: null,
      rows,
    });
  }
  if (parsed.data.autoApply === "fill_blank") await autoApplyProposal(ctx, { proposalId, mode: "fill_blank", effectKey, claim });
  return { outputKind: "proposal", outputRef: proposalId };
}
