"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { storeFile } from "@/lib/storage/store-file";
import { closeDeadline } from "@/server/deadlines/close-deadline";
import type { ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { isProposalResult } from "../../_shared/is-proposal-result";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateWork } from "../../_shared/revalidate-work";

// Closes an open deadline with a note, an uploaded proof file, or both. The file is stored first, then linked.
export async function closeDeadlineAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await requireCtx();
    const proof = formData.get("proof");
    let proofFileId: string | undefined;
    if (proof instanceof File && proof.size > 0) {
      const stored = await storeFile(ctx, {
        name: proof.name,
        mimeType: proof.type || "application/octet-stream",
        bytes: new Uint8Array(await proof.arrayBuffer()),
      });
      proofFileId = stored.id;
    }
    const result = await closeDeadline(ctx, {
      deadlineId: formText(formData, "deadlineId") ?? "",
      proofNote: formText(formData, "proofNote"),
      proofFileId,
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
