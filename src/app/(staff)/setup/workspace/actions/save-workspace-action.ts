"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { saveWorkspaceLogo } from "@/server/workspace-settings/save-workspace-logo";
import { updateWorkspaceFirm } from "@/server/workspace-settings/update-workspace-firm";
import { updateWorkspaceName } from "@/server/workspace-settings/update-workspace-name";
import { readFormText } from "../../../_shared/read-form-text";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Saves the workspace name, firm address and UEN and, when a new file was picked, the logo.
export async function saveWorkspaceAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await updateWorkspaceName(ctx, { name: readFormText(formData, "name") });
    await updateWorkspaceFirm(ctx, {
      firmAddress: readFormText(formData, "firmAddress"),
      firmUen: readFormText(formData, "firmUen"),
    });
    const logo = formData.get("logo");
    if (logo instanceof File && logo.size > 0) {
      await saveWorkspaceLogo(ctx, { name: logo.name, bytes: new Uint8Array(await logo.arrayBuffer()) });
    }
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
