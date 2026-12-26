"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { convertWordSection } from "@/server/templates/word-section/convert-word-section";
import type { ActionResult } from "../../_shared/action-result";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateSections } from "../_lib/revalidate-sections";

// Keeps a section that is still a Word file as text of Oakportal, from its own page or from the service catalogue.
export async function convertWordSectionAction(input: { sectionId: string; seenVersion: number }): Promise<ActionResult> {
  try {
    await convertWordSection(await requireCtx(), input);
  } catch (err) {
    return mapActionError(err);
  }
  revalidateSections();
  return { ok: true };
}
