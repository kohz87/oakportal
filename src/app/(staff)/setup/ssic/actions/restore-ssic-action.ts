"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { restoreSsicCode } from "@/server/ssic/restore-ssic-code";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Puts an archived SSIC code back in the list.
export async function restoreSsicAction(ssicId: string): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await restoreSsicCode(ctx, { ssicId });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/setup/ssic");
  return { ok: true };
}
