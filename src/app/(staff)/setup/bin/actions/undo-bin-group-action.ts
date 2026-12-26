"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { undoBinGroup, type UndoneBinGroup } from "@/server/templates/clear/undo-bin-group";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Brings back everything of one move to the recycle bin that is still there.
export async function undoBinGroupAction(groupId: string): Promise<ActionResult<UndoneBinGroup>> {
  try {
    const undone = await undoBinGroup(await requireCtx(), { groupId });
    revalidatePath("/", "layout");
    return { ok: true, ...undone };
  } catch (err) {
    return mapActionError(err);
  }
}
