"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createTemplate } from "@/server/templates/create-template";
import { actionErrorState } from "../../_lib/action-error-state";
import type { TemplateActionState } from "../../_lib/template-action-state";

// Creates an empty template and returns its id, so the screen can open the editor.
export async function createTemplateAction(input: { name?: string; category?: string }): Promise<TemplateActionState> {
  let id: string;
  try {
    const ctx = await requireCtx();
    const created = await createTemplate(ctx, {
      name: input.name?.trim() || "Untitled template",
      category: input.category || "OTHER",
      pageSize: "A4",
    });
    id = created.value.id;
  } catch (err) {
    return actionErrorState(err);
  }
  revalidatePath("/setup/templates");
  return { ok: true, id };
}
