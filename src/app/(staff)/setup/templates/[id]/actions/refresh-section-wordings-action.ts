"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { refreshSectionWordings } from "@/server/templates/library/refresh-section-wordings";

// The wording of now of the sections the template on screen follows. A read in passing: when it fails the page keeps what it shows, and the publish itself says what is wrong.
export async function refreshSectionWordingsAction(templateId: string, names: string[]): Promise<{ ok: true; words: Record<string, TiptapNode> } | { ok: false }> {
  try {
    return { ok: true, words: await refreshSectionWordings(await requireCtx(), String(templateId), Array.isArray(names) ? names.map(String) : []) };
  } catch {
    return { ok: false };
  }
}
