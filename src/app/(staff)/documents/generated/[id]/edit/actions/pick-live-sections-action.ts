"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { AddedSection } from "@/lib/templates/sections/document-sections-schema";
import { pickLiveSections } from "@/server/generation/live/sections/pick-live-sections";
import type { SignedSection } from "@/server/generation/live/sections/signed-section";
import type { ActionResult } from "../../../../../_shared/action-result";
import { mapActionError } from "../../../../../_shared/map-action-error";

// Sections to add to this document, made for it by the server. Saves nothing.
export async function pickLiveSectionsAction(input: { documentId: string; added: AddedSection[] }): Promise<ActionResult<{ section: SignedSection }>> {
  try {
    return { ok: true, section: await pickLiveSections(await requireCtx(), input) };
  } catch (err) {
    return mapActionError(err);
  }
}
