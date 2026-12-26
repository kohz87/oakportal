"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { convertAllWordSections, type ConvertedSection } from "@/server/templates/word-section/convert-all-word-sections";
import type { ActionResult } from "../../_shared/action-result";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateSections } from "../_lib/revalidate-sections";

// Converts every section that is still a Word file, and says of each how it went.
export async function convertAllWordSectionsAction(): Promise<ActionResult<{ sections: ConvertedSection[] }>> {
  try {
    const sections = await convertAllWordSections(await requireCtx());
    revalidateSections();
    return { ok: true, sections };
  } catch (err) {
    return mapActionError(err);
  }
}
