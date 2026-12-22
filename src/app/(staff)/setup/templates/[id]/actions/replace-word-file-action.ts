"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { replaceWordTemplateFile } from "@/server/templates/replace-word-template-file";
import type { ActionResult } from "../../../../_shared/action-result";
import { formText } from "../../../../_shared/form-text";
import { mapActionError } from "../../../../_shared/map-action-error";
import { readSeenVersion } from "../../../_lib/read-seen-version";

// Replaces a Word template's Word file with the uploaded .docx. The result says how many fields the new file has, and what in it
// Oakportal cannot fill yet.
export async function replaceWordFileAction(
  _previous: unknown,
  formData: FormData,
): Promise<ActionResult<{ version: number; fieldCount: number; unsupported: string[] }>> {
  const file = formData.get("file");
  const templateId = formText(formData, "templateId") ?? "";
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Choose a Word file (.docx) to upload.", fieldErrors: { file: ["Choose a Word file (.docx)."] } };
  }
  try {
    const ctx = await requireCtx();
    const done = await replaceWordTemplateFile(ctx, { templateId, fileName: file.name, bytes: new Uint8Array(await file.arrayBuffer()), seenVersion: readSeenVersion(formData) });
    revalidatePath("/setup/templates");
    revalidatePath("/setup/templates/" + templateId);
    return { ok: true, ...done };
  } catch (err) {
    return mapActionError(err);
  }
}
