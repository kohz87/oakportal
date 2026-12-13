"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { updateEsigningCcEmails } from "@/server/workspace-settings/update-esigning-cc-emails";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Saves the whole "Always send a copy to" list and returns it as stored.
export async function saveAlwaysCcAction(emails: string[]): Promise<ActionResult<{ emails: string[] }>> {
  try {
    const ctx = await requireCtx();
    const saved = await updateEsigningCcEmails(ctx, { emails });
    revalidatePath("/setup/workspace");
    return { ok: true, emails: saved };
  } catch (err) {
    return mapActionError(err);
  }
}
