"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { saveTemplateResolutions } from "@/server/templates/save-template-resolutions";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Saves "Resolutions in this template". Refreshes the template page on success.
export async function saveTemplateResolutionsAction(input: { templateId: string; seenVersion: number; list: ResolutionList }): Promise<ActionResult<{ version: number }>> {
  try {
    const result = await saveTemplateResolutions(await requireCtx(), input);
    revalidatePath("/setup/templates/" + input.templateId);
    return { ok: true, version: result.version };
  } catch (err) {
    return mapActionError(err);
  }
}
