"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { moveToBin } from "@/server/templates/clear/move-to-bin";
import type { MovedToBin } from "@/server/templates/clear/write-bin-group";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Moves templates and sections to the recycle bin together, or none of them.
export async function moveToBinAction(ids: { templateIds?: string[]; sectionIds?: string[] }): Promise<ActionResult<MovedToBin>> {
  try {
    const moved = await moveToBin(await requireCtx(), ids);
    revalidatePath("/", "layout");
    return { ok: true, ...moved };
  } catch (err) {
    return mapActionError(err);
  }
}
