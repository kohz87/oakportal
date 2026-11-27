"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { discardPartialDraft } from "@/server/templates/discard-partial-draft";
import { formText } from "../../../_lib/form-text";

// Drops the unpublished draft of a partial; the published wording stays as it is. A refusal (no draft, no permission) just reloads the page.
export async function discardPartialDraftAction(formData: FormData): Promise<void> {
  const id = formText(formData, "id");
  try {
    await discardPartialDraft(await requireCtx(), id);
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
  }
  revalidatePath("/setup/partials/" + id);
}
