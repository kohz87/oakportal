import type { ActionState } from "../../../_shared/action-result";

// A rule reference clash, shown on the rule reference field (which opens its "Reference names" fold).
export function codeConflict(message: string): ActionState {
  return { ok: false, error: message, fieldErrors: { code: [message] } };
}
