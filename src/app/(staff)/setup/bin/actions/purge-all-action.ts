"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { purgeDeletedBefore } from "@/server/recycle-bin/purge-deleted-before";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Deletes for good everything in the bin that can be purged (each purge writes its own audit entry). Companies,
// contacts and vault documents stay in the bin: their linked records and files would be lost.
export async function purgeAllAction(): Promise<ActionResult<{ purged: number; skipped: number }>> {
  try {
    const ctx = await requireCtx();
    const result = await purgeDeletedBefore(ctx, new Date());
    revalidatePath("/setup/bin");
    return { ok: true, purged: result.purged, skipped: result.skipped };
  } catch (err) {
    return mapActionError(err);
  }
}
