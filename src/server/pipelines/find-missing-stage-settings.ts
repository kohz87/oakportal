import { readStoredConfig } from "./read-stored-config";

// What a stage of the new types still needs before it can be published (empty when it is ready).
export function findMissingStageSettings(actionType: string, actionConfig: unknown): string[] {
  const config = readStoredConfig(actionConfig);
  const has = (key: string) => typeof config[key] === "string" && config[key] !== "";
  if (actionType === "FORM_REQUEST") return has("formId") ? [] : ["choose a form."];
  if (actionType === "DOCUMENT_REQUEST") {
    return Array.isArray(config.items) && config.items.length > 0 ? [] : ["add at least one document to ask for."];
  }
  if (actionType === "APPROVAL") return has("approverUserId") || has("approverRoleId") ? [] : ["choose an approver (a member or a role)."];
  if (actionType === "CREATE_SERVICE") return has("serviceVariantId") ? [] : ["choose the service to create."];
  if (actionType === "WAIT_UNTIL") {
    if (config.mode === "DUE_DATE") return [];
    return has("date") ? [] : ["choose the date to wait for."];
  }
  return [];
}
