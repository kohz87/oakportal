"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { syncMailbox } from "@/server/mailbox-sync/sync-mailbox";
import { mailboxSyncMessage } from "@/server/mailbox-sync/mailbox-sync-message";
import type { ActionResult } from "../../_shared/action-result";
import { mapActionError } from "../../_shared/map-action-error";

// Sync now: reads the shared mailbox once, for the person's workspace. The permission and the audit entry are in syncMailbox.
export async function syncMailboxAction(): Promise<ActionResult<{ message: string }>> {
  try {
    const ctx = await requireCtx();
    const result = await syncMailbox(ctx);
    revalidatePath("/communication");
    revalidatePath("/companies/[id]", "page");
    const message = mailboxSyncMessage(result);
    return result.status === "done" && !result.ok ? { ok: false, error: message, fieldErrors: {} } : { ok: true, message };
  } catch (err) {
    return mapActionError(err);
  }
}
