"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { RestoreState } from "@/components/history/history-types";
import { requireCtx } from "@/lib/auth/require-ctx";
import { setFlashMessage } from "@/lib/ui/set-flash-message";
import { restoreDocumentVersion } from "@/server/generation/versions/restore-document-version";
import { formText } from "../../../../../_shared/form-text";
import { mapActionError } from "../../../../../_shared/map-action-error";

// Puts an older version of a draft back as a new version, then shows the history with it. Without a readable seenVersion it is 0, which
// is never the newest version, so the restore is refused as out of date.
export async function restoreDocumentVersionAction(_previous: RestoreState, formData: FormData): Promise<RestoreState> {
  const documentId = formText(formData, "id") ?? "";
  const numberOf = (name: string) => Number(formText(formData, name)) || 0;
  try {
    const ctx = await requireCtx();
    await restoreDocumentVersion(ctx, { documentId, number: numberOf("version"), seenVersion: numberOf("seenVersion") });
  } catch (err) {
    const failed = mapActionError(err);
    return { error: failed.error };
  }
  await setFlashMessage("version-restored");
  revalidatePath("/documents/generated");
  revalidatePath("/documents/generated/" + documentId);
  revalidatePath("/documents/generated/" + documentId + "/edit");
  revalidatePath("/documents/generated/" + documentId + "/history");
  redirect("/documents/generated/" + documentId + "/history");
}
