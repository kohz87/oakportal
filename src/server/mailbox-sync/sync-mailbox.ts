import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { getGraphToken } from "@/lib/graph/get-graph-token";
import { withAdvisoryLock } from "@/lib/jobs/with-advisory-lock";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { FolderOutcome } from "./folder-outcome";
import { loadAddressBook } from "./load-address-book";
import { loadMailboxTarget } from "./load-mailbox-target";
import { MAILBOX_FOLDERS } from "./mailbox-sync-constants";
import type { MailboxSyncResult } from "./mailbox-sync-result";
import { syncMailboxFolder } from "./sync-mailbox-folder";

// Reads the shared mailbox's Inbox and Sent Items for the ctx workspace and turns mail to or from a known company address into
// Communication rows (see store-mail-message.ts). One run at a time per workspace (the same lock for the job and for Sync now), safe to
// run again at any time. The background job and the Sync now button both come here; the ctx needs communication:create. One audit
// entry per run carries counts only, never a subject or an address. A run by the background job with nothing new is not audited.
export async function syncMailbox(ctx: Ctx, now: Date = new Date()): Promise<MailboxSyncResult> {
  await requirePermission(ctx, "communication", "create");
  const target = await loadMailboxTarget(ctx);
  if (!target) return { status: "not-configured" };
  const locked = await withAdvisoryLock("mailbox-sync:" + ctx.workspaceId, async () => {
    const book = await loadAddressBook(ctx, target.mailbox);
    const getToken = () => getGraphToken(target.credentials);
    const folders: FolderOutcome[] = [];
    for (const folder of MAILBOX_FOLDERS) {
      const outcome = await syncMailboxFolder(ctx, target, getToken, folder, book, now);
      folders.push(outcome);
      // The settings changed while it ran: the next folder would read the old mailbox, so the run ends here.
      if (outcome.stopped) break;
    }
    return folders;
  });
  if (!locked.ran) return { status: "already-running" };
  const folders = locked.value;
  const seen = folders.reduce((sum, f) => sum + f.seen, 0);
  const linked = folders.reduce((sum, f) => sum + f.linked, 0);
  const ok = folders.every((f) => f.ok);
  if (ctx.actor !== "system" || linked > 0) {
    await getScopedDb(ctx).$transaction((tx) =>
      writeAudit(tx, ctx, {
        action: "MAILBOX_SYNCED",
        resource: "communication",
        summary: "Read the shared mailbox: " + seen + " messages seen, " + linked + " emails added" + (ok ? "" : ", not finished"),
        after: { seen, linked, ok },
      }),
    );
  }
  return { status: "done", ok, seen, linked, folders };
}
