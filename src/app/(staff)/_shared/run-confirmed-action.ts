import type { ActionResult, ActionState } from "./action-result";

// Runs the server action behind a confirmed button. When it worked, the done message (if there is one) is shown as a toast and null is
// returned; when it failed, the action's error text is returned for the dialog to show.
export async function runConfirmedAction(
  action: (state: ActionState, formData: FormData) => Promise<ActionResult>,
  formData: FormData,
  doneMessage: string | undefined,
  toast: ((message: string) => void) | undefined,
): Promise<string | null> {
  const result = await action(null, formData);
  if (!result.ok) return result.error;
  if (doneMessage) toast?.(doneMessage);
  return null;
}
