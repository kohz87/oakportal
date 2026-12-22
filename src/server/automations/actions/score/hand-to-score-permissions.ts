import type { PermissionResource } from "@/lib/permissions/resources";
import type { StepPermission } from "../action-permissions";
import { taskStepNumberOfWhat } from "./task-step-number-of-what";

// What the owner must be able to read for Hand to Score, given the chosen record. The Score trigger being on is checked separately
// (problemsForHandToScore at turn-on, loadScoreTrigger at run time). Used by both checks, the same way recordStepPermissions is.
export function handToScorePermissions(config: Record<string, unknown>): StepPermission[] {
  const what = typeof config.what === "string" ? config.what : "";
  const resource: PermissionResource =
    what === "intake_item"
      ? "intake"
      : what === "finalised_vault_copy"
        ? "vault"
        : taskStepNumberOfWhat(what) !== null
          ? "tasks"
          : "companies";
  return [{ resource, action: "read" }];
}
