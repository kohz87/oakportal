import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { deleteFormDraftAction } from "../actions/delete-form-draft-action";

// The delete action answers null on success (or an error); the confirm helper wants an ok-or-error result.
export async function deleteDraftResult(_state: ActionState, formData: FormData): Promise<ActionResult> {
  const result = await deleteFormDraftAction(null, formData);
  return result && !result.ok ? result : { ok: true };
}
