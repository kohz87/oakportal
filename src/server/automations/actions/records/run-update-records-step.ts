import { getScopedDb } from "@/lib/db/scoped";
import { countNoun } from "@/lib/labels/count-noun";
import { readIdNumberMatch } from "@/server/forms/read-id-number-match";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { autoApplyProposal } from "@/server/intake/auto-apply-proposal";
import { linkProposalForAutomation } from "@/server/intake/link-proposal-for-automation";
import type { AutomationActionInput, AutomationActionOutput } from "../action-adapter";
import { buildNewContactRows } from "./build-new-contact-rows";
import { contactNameOfResponse } from "./contact-name-of-response";
import { createAutomationProposal } from "./create-automation-proposal";
import { proposalOutputKind } from "./proposal-output-kind";
import { findResponseProposal } from "./find-response-proposal";
import { isDecidedProposal } from "./is-decided-proposal";
import { loadAutomationName } from "./load-automation-name";
import { matchResponseContact } from "./match-response-contact";
import { updateRecordsConfigSchema } from "./records-config-schemas";
import { assertStepAuthority } from "./assert-step-authority";
import { resolveRunCompany } from "./resolve-run-company";
import { writeProposalFields } from "./write-proposal-fields";

// UPDATE_RECORDS_FROM_RESPONSE (DESIGN 3.9). Finds or makes the response's intake item (deterministic id), matches the contact by email (and
// by ID number when asked), links exactly one match, proposes a new contact when there is none, resolves the company, and auto-applies
// blank fields when the settings say so. Nothing on a record changes here except through the intake item, and a person always accepts a
// new contact. Every write holds the step's claim, so a retry makes no second item, link or value.
export async function runUpdateRecordsStep(input: AutomationActionInput): Promise<AutomationActionOutput> {
  const parsed = updateRecordsConfigSchema.safeParse(input.config ?? {});
  if (!parsed.success) throw new ValidationError("These settings are not valid. Edit the step and save it again.");
  const config = parsed.data;
  const { ctx, claim, effectKey } = input;
  await assertStepAuthority(ctx, "UPDATE_RECORDS_FROM_RESPONSE", config);
  const submissionId = input.subject.id;
  const submission = await getScopedDb(ctx).formSubmission.findFirst({
    where: { id: submissionId, deletedAt: null },
    select: { id: true, companyId: true, answers: true, metadata: true, respondentName: true, respondentEmail: true },
  });
  if (!submission) throw new NotFoundError("The response no longer exists.");
  const answers = (submission.answers ?? {}) as Record<string, unknown>;
  const name = submission.respondentName?.trim() ?? "";
  const email = submission.respondentEmail?.trim() ?? "";

  const existing = await findResponseProposal(ctx, { submissionId, effectKey });
  if (existing && (await isDecidedProposal(ctx, existing))) {
    return { outputKind: await proposalOutputKind(ctx, existing.id), outputRef: existing.id };
  }
  const canPropose = config.proposeNewContact && name !== "" && email !== "";
  if (!existing && !canPropose) return { outputKind: "none", outputRef: submissionId };

  const idMatch = readIdNumberMatch(submission.metadata);
  // An item that already has its contact keeps it: nothing is matched, so a shared email cannot stop the step.
  let contactId = existing?.contactId ?? null;
  if (contactId === null) {
    const match = await matchResponseContact(ctx, { respondentEmail: email || null, idNumberHash: idMatch?.hash ?? null, contactMatch: config.contactMatch });
    if (match.contactIds.length > 1) {
      throw new ValidationError(countNoun(match.contactIds.length, "contact") + " match this response " + match.basis + "; link one in intake.");
    }
    contactId = match.contactIds[0] ?? null;
    if (!existing && contactId !== null) return { outputKind: "none", outputRef: submissionId };
  }
  const newContactRows =
    config.proposeNewContact && contactId === null
      ? buildNewContactRows({ respondentName: await contactNameOfResponse(ctx, { formId: input.subject.formId, respondentName: name, answers }), respondentEmail: email, idNumber: idMatch ? answers[idMatch.fieldKey] : null })
      : [];
  // With no name for a new contact (the response is shown under the company's name) there is nothing a person could accept: no empty item.
  if (!existing && newContactRows.length === 0) return { outputKind: "none", outputRef: submissionId };

  const automationName = await loadAutomationName(ctx, input.automationId);
  const proposalId =
    existing?.id ??
    (await createAutomationProposal(ctx, {
      automationName,
      effectKey,
      claim,
      subjectId: submissionId,
      resource: "forms",
      title: "Response from " + name,
      companyId: null,
      contactId: null,
      rows: newContactRows,
    }));
  const companyId = await resolveRunCompany(ctx, {
    companyFrom: config.companyFrom,
    submissionCompanyId: submission.companyId,
    contactId,
    answers,
  });
  const link = await linkProposalForAutomation(ctx, { proposalId, subjectId: submissionId, effectKey, automationName, contactId, companyId, claim });
  if (link.outcome === "decided") return { outputKind: await proposalOutputKind(ctx, proposalId), outputRef: proposalId };

  // Only an item with no contact is offered a new one; on a linked item it would block Apply.
  if (link.contactId === null) await writeProposalFields(ctx, { proposalId, effectKey, claim, rows: newContactRows });
  if (config.autoApply === "fill_blank") await autoApplyProposal(ctx, { proposalId, mode: "fill_blank", effectKey, claim, companyFollowsContact: config.companyFrom === "contact" });
  return { outputKind: link.companyTaken ? "proposalOtherCompany" : "proposal", outputRef: proposalId };
}
