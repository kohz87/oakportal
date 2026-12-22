import type { Ctx } from "@/lib/ctx/types";
import { loadAutomation } from "./load-automation";
import { problemsForAiConnector } from "./problems-for-ai-connector";
import { problemsForConditions } from "./problems-for-conditions";
import { problemsForForm } from "./problems-for-form";
import { problemsForPermissions } from "./problems-for-permissions";
import { problemsForRecordSteps } from "./problems-for-record-steps";
import { problemsForSteps } from "./problems-for-steps";
import { readAutomationSteps } from "./read-automation-steps";

// Every reason an automation cannot be turned on yet, as plain sentences (an empty list means it can be). Used by the Enable button
// and again by the enable service, which refuses with this list. Reads only; nothing is changed.
export async function findEnableProblems(ctx: Ctx, automationId: string): Promise<string[]> {
  const automation = await loadAutomation(ctx, automationId, { includeArchived: true });
  if (automation.deletedAt !== null) return ["This automation is archived. Make a new one instead."];
  const steps = await readAutomationSteps(ctx, automationId);
  const problems: string[] = [
    ...(await problemsForForm(ctx, automation.trigger, automation.formId)),
    ...(await problemsForConditions(ctx, automation.trigger, automation.formId, automation.conditions)),
    ...(await problemsForSteps(ctx, automation, steps)),
  ];
  const actionTypes = steps.map((step) => step.actionType);
  problems.push(...(await problemsForPermissions(ctx, steps)));
  problems.push(...(await problemsForRecordSteps(ctx, automation, steps)));
  if (actionTypes.includes("AI_REVIEW")) problems.push(...(await problemsForAiConnector(ctx)));
  // Keep each sentence once, in the order found.
  return [...new Set(problems)];
}
