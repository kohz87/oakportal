"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { RestoreState } from "@/components/history/history-types";
import { requireCtx } from "@/lib/auth/require-ctx";
import { setFlashMessage } from "@/lib/ui/set-flash-message";
import { restoreTemplateVersion } from "@/server/templates/versions/restore-template-version";
import { actionErrorState } from "../../../../_lib/action-error-state";
import { formText } from "../../../../_lib/form-text";
import { readSeenVersion } from "../../../../_lib/read-seen-version";

// Puts an older version of a template back as a new version, then shows the history with it.
export async function restoreTemplateVersionAction(_previous: RestoreState, formData: FormData): Promise<RestoreState> {
  const id = formText(formData, "id");
  try {
    const ctx = await requireCtx();
    await restoreTemplateVersion(ctx, { templateId: id, version: Number(formText(formData, "version")) || 0, seenVersion: readSeenVersion(formData) });
  } catch (err) {
    return { error: actionErrorState(err).error };
  }
  await setFlashMessage("version-restored");
  revalidatePath("/setup/templates");
  revalidatePath("/setup/templates/" + id);
  revalidatePath("/setup/templates/" + id + "/history");
  redirect("/setup/templates/" + id + "/history");
}
