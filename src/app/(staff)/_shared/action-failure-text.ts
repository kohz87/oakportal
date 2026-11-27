import type { ActionState } from "./action-result";

// The summary line of a failed result, or null when it worked (or nothing ran).
export function actionFailureText(state: ActionState): string | null {
  return state && !state.ok ? state.error : null;
}
