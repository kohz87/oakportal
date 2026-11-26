"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { archiveForm } from "@/server/forms/archive-form";
import { publishForm } from "@/server/forms/publish-form";
import { unpublishForm } from "@/server/forms/unpublish-form";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Publishes, unpublishes or archives a form. The public link follows the status.
export async function setFormStatusAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const formId = readText(formData, "formId");
    const status = readText(formData, "status");
    if (status === "PUBLISHED") await publishForm(ctx, formId);
    else if (status === "ARCHIVED") await archiveForm(ctx, formId);
    else await unpublishForm(ctx, formId);
    revalidateForms(formId);
    return { ok: true, formId };
  } catch (err) {
    return mapActionError(err);
  }
}
