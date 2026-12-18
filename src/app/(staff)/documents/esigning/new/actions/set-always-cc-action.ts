"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { setEsigningCcEmail } from "@/server/workspace-settings/set-esigning-cc-email";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Puts one address on, or takes it off, the workspace list of Always CC, and returns the list as stored.
export async function setAlwaysCcAction(input: unknown): Promise<ActionResult<{ emails: string[] }>> {
  try {
    const ctx = await requireCtx();
    const emails = await setEsigningCcEmail(ctx, input);
    revalidatePath("/setup/workspace");
    return { ok: true, emails };
  } catch (err) {
    return mapActionError(err);
  }
}
