"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { replaceOptionPresetCsv } from "@/server/forms/replace-option-preset-csv";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "../_lib/form-action-state";
import { revalidateForms } from "../_lib/revalidate-forms";

const MAX_FILE_BYTES = 5_000_000;

// Replaces a list's options from a CSV file or pasted CSV text. A file over 5 MB is refused before it is read.
export async function replaceOptionPresetAction(form: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const file = form.get("file");
    let csv = String(form.get("csv") ?? "");
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_FILE_BYTES) return { ok: false, error: "The file is over 5 MB.", fieldErrors: {} };
      csv = await file.text();
    }
    await replaceOptionPresetCsv(ctx, { presetId: String(form.get("presetId") ?? ""), csv });
    revalidateForms(null);
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
