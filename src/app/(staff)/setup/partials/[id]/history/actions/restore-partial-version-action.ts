"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { RestoreState } from "@/components/history/history-types";
import { requireCtx } from "@/lib/auth/require-ctx";
import { setFlashMessage } from "@/lib/ui/set-flash-message";
import { restorePartialVersion } from "@/server/templates/versions/restore-partial-version";
import { actionErrorState } from "../../../../_lib/action-error-state";
import { formText } from "../../../../_lib/form-text";
import { readSeenVersion } from "../../../../_lib/read-seen-version";

// Publishes an older version of a standard clause again as a new version, then shows the history with it.
export async function restorePartialVersionAction(_previous: RestoreState, formData: FormData): Promise<RestoreState> {
  const id = formText(formData, "id");
  try {
    const ctx = await requireCtx();
    await restorePartialVersion(ctx, { partialId: id, version: Number(formText(formData, "version")) || 0, seenVersion: readSeenVersion(formData) });
  } catch (err) {
    return { error: actionErrorState(err).error };
  }
  await setFlashMessage("version-restored");
  revalidatePath("/setup/partials");
  revalidatePath("/setup/partials/" + id);
  revalidatePath("/setup/partials/" + id + "/history");
  redirect("/setup/partials/" + id + "/history");
}
