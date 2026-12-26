"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createLibrarySection } from "@/server/templates/library/create-library-section";
import { actionErrorState } from "../../_lib/action-error-state";
import type { TemplateActionState } from "../../_lib/template-action-state";

// Adds a section to the library from the Add section dialog.
export async function createSectionAction(input: { name: string; category: string; wording: string; use: string }): Promise<TemplateActionState> {
  try {
    const { id } = await createLibrarySection(await requireCtx(), input);
    revalidatePath("/setup/sections");
    return { ok: true, id };
  } catch (err) {
    const state = actionErrorState(err);
    return { ...state, error: Object.values(state.fieldErrors ?? {}).flat()[0] ?? state.error };
  }
}
