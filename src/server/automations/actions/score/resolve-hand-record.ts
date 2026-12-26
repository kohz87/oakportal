import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { StepClaim } from "../../run/hold-step-claim";
import type { AutomationTriggerName } from "../../automation-kinds";
import { findResponseProposal } from "../records/find-response-proposal";
import { liveCompanyId } from "../records/live-company-id";
import { flagStepNeedsInput } from "../documents/flag-step-needs-input";
import { resolveSubjectCompany } from "../documents/resolve-subject-company";
import type { HandToScoreConfig } from "./hand-to-score-config-schema";
import { nearestEarlierProposal } from "./nearest-earlier-proposal";
import { stepRunAt } from "./step-run-at";
import { taskStepNumberOfWhat } from "./task-step-number-of-what";
import { vaultCopyIdOf } from "./vault-copy-id-of";
import type { AutomationHandKind } from "@/server/score/hand-automation-to-score";

const NEEDS_COMPANY_TEXT = "This step needs a company. Choose one for this run on the run page.";

export interface ResolveHandInput {
  config: HandToScoreConfig;
  kind: AutomationHandKind;
  subject: { id: string; trigger: AutomationTriggerName; formId: string | null };
  runId: string;
  position: number;
  effectKey: string;
  claim: StepClaim;
}

// The id of the record the step hands over, read from what the step is set to send. A company with none (or a chosen one that was deleted) waits
// for "Choose company". A choice that names an earlier step needs that step to have made its record. Each kind's own service checks the read
// permission when the payload is built.
export async function resolveHandRecord(ctx: Ctx, input: ResolveHandInput): Promise<string> {
  const { what } = input.config;
  if (what === "company") {
    const companyId = input.config.chosenCompanyId
      ? await liveCompanyId(ctx, input.config.chosenCompanyId)
      : await resolveSubjectCompany(ctx, input.subject);
    if (!companyId) {
      await flagStepNeedsInput(ctx, input.claim, "company");
      throw new ValidationError(NEEDS_COMPANY_TEXT);
    }
    return companyId;
  }
  if (what === "intake_item") {
    const made = await nearestEarlierProposal(ctx, input.runId, input.position);
    if (made) return made;
    const response = input.subject.trigger === "FORM_SUBMITTED" ? await findResponseProposal(ctx, { submissionId: input.subject.id, effectKey: input.effectKey }) : null;
    if (!response) throw new ValidationError("There is no intake item to hand to Score for this run. Choose another record.");
    return response.id;
  }
  if (what === "finalised_vault_copy") {
    const vaultId = input.subject.trigger === "DOCUMENT_FINALISED" ? await vaultCopyIdOf(ctx, input.subject.id) : null;
    if (!vaultId) throw new ValidationError("This document has no vault copy to hand to Score yet.");
    return vaultId;
  }
  const stepNumber = taskStepNumberOfWhat(what);
  if (stepNumber === null || stepNumber - 1 >= input.position) throw new ValidationError("The task to hand to Score must come from an earlier step.");
  const earlier = await stepRunAt(ctx, input.runId, stepNumber - 1);
  if (!earlier || earlier.actionType !== "START_TASK" || earlier.status !== "SUCCEEDED" || earlier.outputKind !== "task" || !earlier.outputRef) {
    throw new ValidationError("The task step chosen for Score has not made a task. Choose another step.");
  }
  return earlier.outputRef;
}
