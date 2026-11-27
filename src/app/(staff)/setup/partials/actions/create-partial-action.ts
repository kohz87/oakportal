"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { ConflictError, ValidationError } from "@/lib/errors";
import { createPartialFromName } from "@/server/templates/create-partial-from-name";
import { actionErrorState } from "../../_lib/action-error-state";
import type { TemplateActionState } from "../../_lib/template-action-state";

// Creates an empty partial from the name typed in the create dialog. The reference name ({{> name}}) is made from it, with a
// -2, -3 suffix when taken. Errors about the reference name are not about what was typed, so they never go under the Name field.
export async function createPartialAction(input: { name?: string }): Promise<TemplateActionState> {
  const displayName = (input.name ?? "").trim();
  if (!displayName) return { ok: false, error: "Give the partial a name.", fieldErrors: { name: ["Name is required"] } };
  let id: string;
  try {
    const ctx = await requireCtx();
    const created = await createPartialFromName(ctx, displayName);
    id = created.value.id;
  } catch (err) {
    if (err instanceof ValidationError) return { ok: false, error: "A reference name could not be made from that name. Try a different name." };
    if (err instanceof ConflictError) return { ok: false, error: err.message };
    return actionErrorState(err);
  }
  revalidatePath("/setup/partials");
  return { ok: true, id };
}
