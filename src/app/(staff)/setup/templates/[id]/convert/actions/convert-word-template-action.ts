"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/require-ctx";
import { convertWordTemplate } from "@/server/templates/convert-word/convert-word-template";
import { actionErrorState } from "../../../../_lib/action-error-state";
import type { TemplateActionState } from "../../../../_lib/template-action-state";

// Makes the Oakportal version of a Word template and opens its report.
export async function convertWordTemplateAction(templateId: string): Promise<TemplateActionState> {
  let id: string;
  try {
    id = (await convertWordTemplate(await requireCtx(), templateId)).id;
  } catch (err) {
    return actionErrorState(err);
  }
  revalidatePath("/setup/templates");
  redirect("/setup/templates/" + id + "/convert");
}
