import type { Ctx } from "@/lib/ctx/types";
import type { AutomationActionName, AutomationTriggerName } from "./automation-kinds";
import { companyUpdateProblems } from "./company-update-problems";
import { updateRecordsProblems } from "./update-records-problems";

// Problems with the two record steps when turning an automation on, as plain sentences. Auto-apply needs the person turning it on to be
// able to change contacts or companies (the owner is checked again at each run). A company field source that is not valid, a question
// the form does not have, and a source this build cannot read yet are all refused here.
export async function problemsForRecordSteps(
  ctx: Ctx,
  automation: { trigger: AutomationTriggerName; formId: string | null },
  steps: { actionType: AutomationActionName; config: unknown }[],
): Promise<string[]> {
  const problems: string[] = [];
  for (const step of steps) {
    if (step.actionType === "UPDATE_RECORDS_FROM_RESPONSE") {
      problems.push(...(await updateRecordsProblems(ctx, automation.formId, step.config)));
    } else if (step.actionType === "PROPOSE_COMPANY_UPDATE") {
      problems.push(...(await companyUpdateProblems(ctx, automation.trigger, step.config)));
    }
  }
  return problems;
}
