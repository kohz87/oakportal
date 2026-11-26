"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { closeDeadlineWithProof } from "@/server/deadlines/close-deadline-with-proof";
import type { ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { isProposalResult } from "../../_shared/is-proposal-result";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateWork } from "../../_shared/revalidate-work";

// Closes an open deadline with a note, an uploaded proof file, or both. The service checks permission and status,
// then stores the file and closes the deadline.
export async function closeDeadlineAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await requireCtx();
    const proof = formData.get("proof");
    const proofFile =
      proof instanceof File && proof.size > 0
        ? { name: proof.name, mimeType: proof.type || "application/octet-stream", bytes: new Uint8Array(await proof.arrayBuffer()) }
        : undefined;
    const result = await closeDeadlineWithProof(ctx, {
      deadlineId: formText(formData, "deadlineId") ?? "",
      proofNote: formText(formData, "proofNote"),
      proofFile,
    });
    if (isProposalResult(result)) {
      return { ok: false, error: "This change was sent for approval instead of being applied.", fieldErrors: {} };
    }
  } catch (err) {
    return mapActionError(err);
  }
  revalidateWork();
  return { ok: true };
}
