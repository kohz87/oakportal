"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { createOptionPreset } from "@/server/forms/create-option-preset";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "../_lib/form-action-state";
import { revalidateForms } from "../_lib/revalidate-forms";

const MAX_FILE_BYTES = 5_000_000;

// Creates a list from the form: a name, plus a CSV file or pasted CSV text. A file over 5 MB is refused before it is read.
export async function createOptionPresetAction(form: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const file = form.get("file");
    let csv = String(form.get("csv") ?? "");
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_FILE_BYTES) return { ok: false, error: "The file is over 5 MB.", fieldErrors: {} };
      csv = await file.text();
    }
    await createOptionPreset(ctx, { name: String(form.get("name") ?? ""), csv });
    revalidateForms(null);
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
