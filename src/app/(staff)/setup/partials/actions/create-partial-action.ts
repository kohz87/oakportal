"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createPartial } from "@/server/templates/create-partial";
import { actionErrorState } from "../../_lib/action-error-state";
import type { TemplateActionState } from "../../_lib/template-action-state";

// Creates an empty partial under a generated reference name. The editor page renames it.
export async function createPartialAction(): Promise<TemplateActionState> {
  let id: string;
  try {
    const ctx = await requireCtx();
    const reference = "partial-" + Date.now().toString(36);
    const created = await createPartial(ctx, { name: reference, category: "OTHER", displayName: "New partial" });
    id = created.value.id;
  } catch (err) {
    return actionErrorState(err);
  }
  revalidatePath("/setup/partials");
  return { ok: true, id };
}
