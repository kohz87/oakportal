"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { duplicateTemplate } from "@/server/templates/duplicate-template";
import { actionErrorState } from "../../_lib/action-error-state";
import type { TemplateActionState } from "../../_lib/template-action-state";

// Copies a template and returns the copy's id, so the screen can open it.
export async function duplicateTemplateAction(templateId: string): Promise<TemplateActionState> {
  let id: string;
  try {
    id = (await duplicateTemplate(await requireCtx(), templateId)).id;
  } catch (err) {
    return actionErrorState(err);
  }
  revalidatePath("/setup/templates");
  return { ok: true, id };
}
