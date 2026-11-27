"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createPartial } from "@/server/templates/create-partial";
import { actionErrorState } from "../../_lib/action-error-state";
import type { TemplateActionState } from "../../_lib/template-action-state";

// Creates an empty partial from the name typed in the create dialog. The reference name ({{> name}}) is made from it.
export async function createPartialAction(input: { name?: string }): Promise<TemplateActionState> {
  const displayName = (input.name ?? "").trim();
  if (!displayName) return { ok: false, error: "Give the partial a name.", fieldErrors: { name: ["Name is required"] } };
  const reference = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  let id: string;
  try {
    const ctx = await requireCtx();
    const created = await createPartial(ctx, {
      name: /^[a-z]/.test(reference) ? reference.slice(0, 100) : "partial-" + reference.slice(0, 90),
      category: "OTHER",
      displayName: displayName.slice(0, 200),
    });
    id = created.value.id;
  } catch (err) {
    return actionErrorState(err);
  }
  revalidatePath("/setup/partials");
  return { ok: true, id };
}
