"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { closeOlderConversion } from "@/server/templates/convert-word/close-older-conversion";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Closes the note about an older conversion on a template that was corrected by hand. Refreshes the template page on success.
export async function closeOlderConversionAction(input: { templateId: string; seenVersion: number }): Promise<ActionResult<{ version: number }>> {
  try {
    const { version } = await closeOlderConversion(await requireCtx(), input);
    revalidatePath("/setup/templates/" + input.templateId);
    return { ok: true, version };
  } catch (err) {
    return mapActionError(err);
  }
}
