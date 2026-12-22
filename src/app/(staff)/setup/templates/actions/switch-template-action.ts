"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { switchTemplate } from "@/server/templates/switch/switch-template";
import { actionErrorState } from "../../_lib/action-error-state";

// Turns a template on or off as the dialog showed it (stamp). version is set when the switch made a new version of the template.
export async function switchTemplateAction(templateId: string, stamp: string): Promise<{ ok: true; version: number | null } | { ok: false; error: string }> {
  try {
    const { version } = await switchTemplate(await requireCtx(), { templateId, stamp });
    revalidatePath("/setup/templates", "layout");
    return { ok: true, version };
  } catch (err) {
    return { ok: false, error: actionErrorState(err).error ?? "Nothing was changed. Try again." };
  }
}
