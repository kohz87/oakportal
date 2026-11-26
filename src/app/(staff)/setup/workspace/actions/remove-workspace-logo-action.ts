"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { removeWorkspaceLogo } from "@/server/workspace-settings/remove-workspace-logo";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Clears the workspace logo.
export async function removeWorkspaceLogoAction(): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await removeWorkspaceLogo(ctx);
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
