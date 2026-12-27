"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import type { SignedSection } from "@/server/generation/live/sections/signed-section";
import type { ActionResult } from "../../../../../_shared/action-result";
import { mapActionError } from "../../../../../_shared/map-action-error";

// Saves the text, values and sections of a draft with live fields, and prints its PDF again. json is the document as text, because the
// editor's own objects cannot be sent. sections: those added to it since it was saved, as the server handed them out.
export async function saveLiveDocumentAction(input: { documentId: string; revision: number; json: string; sections: SignedSection[] }): Promise<ActionResult<Awaited<ReturnType<typeof saveLiveDocument>>>> {
  try {
    const ctx = await requireCtx();
    const { doc, state } = JSON.parse(input.json) as { doc: unknown; state: unknown };
    const saved = await saveLiveDocument(ctx, { documentId: input.documentId, revision: input.revision, contentJson: doc, liveState: state, sections: input.sections });
    revalidatePath("/documents/generated/" + input.documentId);
    revalidatePath("/documents/generated/" + input.documentId + "/history");
    return { ok: true, ...saved };
  } catch (err) {
    return mapActionError(err);
  }
}
