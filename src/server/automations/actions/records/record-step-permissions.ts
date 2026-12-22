import type { AutomationActionName } from "../../automation-kinds";
import { ACTION_PERMISSIONS, type StepPermission } from "../action-permissions";
import { handToScorePermissions } from "../score/hand-to-score-permissions";
import { ANSWER_SOURCE_PREFIX } from "../documents/placeholder-source";
import { TITLE_TOKEN_PATTERN } from "../tasks/title-tokens";

// What the owner must hold for a step to run, given its saved settings. Document and task steps need to read forms only when a setting takes
// something from the response. The record steps also read contacts and companies to match them
// (DESIGN 3.11 lists only the change permissions; reading is added here so an automation never reads more than its owner could). Auto-apply
// writes through the contact and company services, so it also needs their change permissions. The runner uses this for the owner check and
// the step's grants; enabling checks it too.
export function recordStepPermissions(actionType: AutomationActionName, config: Record<string, unknown>): readonly StepPermission[] {
  if (actionType === "HAND_TO_SCORE") return handToScorePermissions(config);
  const auto = config.autoApply === "fill_blank";
  if (actionType === "UPDATE_RECORDS_FROM_RESPONSE") {
    return [
      { resource: "intake", action: "approve" },
      { resource: "contacts", action: "read" },
      { resource: "companies", action: "read" },
      ...(auto ? [{ resource: "contacts" as const, action: "update" as const }, { resource: "companies" as const, action: "update" as const }] : []),
    ];
  }
  if (actionType === "PROPOSE_COMPANY_UPDATE") {
    return [
      { resource: "intake", action: "approve" },
      { resource: "companies", action: "read" },
      ...(auto ? [{ resource: "companies" as const, action: "update" as const }] : []),
    ];
  }
  const takesAnswers =
    actionType === "PREPARE_DOCUMENT" &&
    Object.values((config.values ?? {}) as Record<string, unknown>).some((source) => typeof source === "string" && source.startsWith(ANSWER_SOURCE_PREFIX));
  const titleTakesResponse =
    actionType === "START_TASK" &&
    [...String(config.titleTemplate ?? "").matchAll(TITLE_TOKEN_PATTERN)].some(([, name]) => name === "form.title" || name?.startsWith("answer."));
  if (takesAnswers || titleTakesResponse) return [...ACTION_PERMISSIONS[actionType], { resource: "forms", action: "read" }];
  return ACTION_PERMISSIONS[actionType];
}
