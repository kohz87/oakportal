import type { AutomationHandKind } from "@/server/score/hand-automation-to-score";
import { taskStepNumberOfWhat } from "./task-step-number-of-what";

// The Score trigger kind each "What to hand to Score" choice sends. Null for a choice this build does not know.
export function scoreKindForWhat(what: string): AutomationHandKind | null {
  if (what === "company") return "HAND_COMPANY";
  if (what === "intake_item") return "INTAKE_ITEM";
  if (what === "finalised_vault_copy") return "VAULT_DOCUMENT";
  if (taskStepNumberOfWhat(what) !== null) return "PIPELINE_STEP";
  return null;
}
