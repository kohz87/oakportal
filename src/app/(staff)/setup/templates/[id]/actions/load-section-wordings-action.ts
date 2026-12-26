"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { loadSectionWordings } from "@/server/templates/library/load-section-wordings";
import { actionErrorState } from "../../../_lib/action-error-state";

// The wording of sections of the library that go into the template on screen, by reference name.
export async function loadSectionWordingsAction(names: string[]): Promise<{ ok: true; words: Record<string, TiptapNode> } | { ok: false; error: string }> {
  try {
    return { ok: true, words: await loadSectionWordings(await requireCtx(), Array.isArray(names) ? names.map(String) : []) };
  } catch (err) {
    return { ok: false, error: actionErrorState(err).error ?? "The section could not be read." };
  }
}
