"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { RecordIds } from "@/lib/templates/clear/clear-types";
import { clearTemplates } from "@/server/templates/clear/clear-templates";
import type { MovedToBin } from "@/server/templates/clear/write-bin-group";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Moves everything but what was ticked to the recycle bin, as the page showed it.
export async function clearTemplatesAction(go: RecordIds, word: string): Promise<ActionResult<MovedToBin>> {
  try {
    const moved = await clearTemplates(await requireCtx(), { go, word });
    revalidatePath("/", "layout");
    return { ok: true, ...moved };
  } catch (err) {
    return mapActionError(err);
  }
}
