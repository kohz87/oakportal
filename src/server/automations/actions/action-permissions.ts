import type { PermissionResource } from "@/lib/permissions/resources";
import type { AutomationActionName } from "../automation-kinds";

export interface StepPermission {
  resource: PermissionResource;
  action: "read" | "create" | "update" | "approve";
}

// What the owner must hold for each step to run. The owner check repeats this at run time; enabling checks it too.
// HAND_TO_SCORE depends on what is handed over: recordStepPermissions replaces this entry with handToScorePermissions.
export const ACTION_PERMISSIONS: Record<AutomationActionName, readonly StepPermission[]> = {
  AI_REVIEW: [{ resource: "forms", action: "update" }],
  UPDATE_RECORDS_FROM_RESPONSE: [{ resource: "intake", action: "approve" }],
  PROPOSE_COMPANY_UPDATE: [{ resource: "intake", action: "approve" }],
  PREPARE_DOCUMENT: [
    { resource: "generation", action: "create" },
    // Drawing the draft's PDF needs it.
    { resource: "generation", action: "update" },
    { resource: "templates", action: "read" },
    { resource: "companies", action: "read" },
  ],
  START_TASK: [
    { resource: "tasks", action: "create" },
    // The task is made for the subject's company, and its title can name it.
    { resource: "companies", action: "read" },
  ],
  HAND_TO_SCORE: [{ resource: "companies", action: "read" }],
};
