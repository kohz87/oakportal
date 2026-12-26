"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { composeTemplate } from "@/server/templates/compose/compose-template";
import { actionErrorState } from "../../../_lib/action-error-state";
import type { TemplateActionState } from "../../../_lib/template-action-state";

// Makes a template from picked sections and returns its id, so the screen can open it. The service checks everything the browser sends.
export async function composeTemplateAction(input: unknown): Promise<TemplateActionState> {
  let id: string;
  try {
    id = (await composeTemplate(await requireCtx(), input)).id;
  } catch (err) {
    return actionErrorState(err);
  }
  revalidatePath("/setup/templates", "layout");
  revalidatePath("/setup/sections", "layout");
  return { ok: true, id };
}
