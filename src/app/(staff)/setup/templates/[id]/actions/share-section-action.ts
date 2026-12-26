"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { saveSectionToLibrary } from "@/server/templates/library/save-section-to-library";
import { actionErrorState } from "../../../_lib/action-error-state";

// Puts a section of the template on screen in the library. The answer is what the section holds from then on: a link to it, and the wording the library has.
export async function shareSectionAction(templateId: string, section: unknown): Promise<{ ok: true; name: string; content: TiptapNode[]; wording: TiptapNode } | { ok: false; error: string }> {
  try {
    const { name, content, wording } = await saveSectionToLibrary(await requireCtx(), { templateId, section });
    revalidatePath("/setup/sections");
    revalidatePath("/setup/templates/" + templateId);
    return { ok: true, name, content, wording };
  } catch (err) {
    const state = actionErrorState(err);
    return { ok: false, error: Object.values(state.fieldErrors ?? {}).flat()[0] ?? state.error ?? "The section could not be saved." };
  }
}
