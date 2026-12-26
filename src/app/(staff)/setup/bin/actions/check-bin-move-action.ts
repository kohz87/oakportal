"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { readBinMove, type BinMoveCheck } from "@/server/templates/clear/read-bin-move";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// What the question before a move to the recycle bin says. Reads only.
export async function checkBinMoveAction(ids: { templateIds?: string[]; sectionIds?: string[] }): Promise<ActionResult<{ check: BinMoveCheck }>> {
  try {
    return { ok: true, check: await readBinMove(await requireCtx(), ids) };
  } catch (err) {
    return mapActionError(err);
  }
}
