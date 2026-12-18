"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { archiveSsicCode } from "@/server/ssic/archive-ssic-code";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Archives one SSIC code. Companies that hold it keep it.
export async function archiveSsicAction(ssicId: string): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await archiveSsicCode(ctx, { ssicId });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/setup/ssic");
  return { ok: true };
}
