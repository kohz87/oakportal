import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { GraphError } from "@/lib/graph/graph-error";
import { logger } from "@/lib/log/logger";
import { deltaStartPath } from "./delta-start-path";
import type { FolderOutcome } from "./folder-outcome";
import { isExpiredDelta } from "./is-expired-delta";
import { FAILED_TEXT, FORBIDDEN_TEXT, type MailboxFolderName } from "./mailbox-sync-constants";
import type { MailboxTarget } from "./mailbox-target";
import { readFolderPages } from "./read-folder-pages";

// One round for one folder of the shared mailbox. It resumes from the saved link; when Graph says that link is no longer valid (410 or a
// sync-state error) it starts again from the look-back window once (the link table keeps rows from doubling). A fresh start that fails
// is not repeated. The outcome is saved on the folder's MailboxSyncState: time, status, a short text and this run's counts. Nothing
// from a message is logged.
export async function syncMailboxFolder(
  ctx: Ctx,
  target: MailboxTarget,
  getToken: () => Promise<string>,
  folder: { folder: MailboxFolderName; graphName: string },
  book: ReadonlyMap<string, readonly string[]>,
  now: Date,
): Promise<FolderOutcome> {
  const scoped = getScopedDb(ctx);
  const existing = await scoped.mailboxSyncState.findFirst({ where: { connectorId: target.connectorId, folder: folder.folder } });
  const state =
    existing ?? (await scoped.mailboxSyncState.create({ data: { workspaceId: ctx.workspaceId, connectorId: target.connectorId, folder: folder.folder } }));
  const fresh = deltaStartPath(target.mailbox, folder.graphName, target.lookbackDays, now);
  const counts = { seen: 0, linked: 0, skipped: 0 };
  let error: string | null = null;
  try {
    const token = await getToken();
    try {
      await readFolderPages(ctx, target, token, state.id, state.deltaLink ?? fresh, book, counts);
    } catch (err) {
      if (state.deltaLink === null || !isExpiredDelta(err)) throw err;
      await scoped.mailboxSyncState.update({ where: { id: state.id }, data: { deltaLink: null } });
      await readFolderPages(ctx, target, token, state.id, fresh, book, counts);
    }
  } catch (err) {
    error = err instanceof GraphError && err.status === 403 ? FORBIDDEN_TEXT : FAILED_TEXT + (err instanceof GraphError ? " (Microsoft Graph " + err.status + ")" : "");
    // Only the kind of failure is logged, never its text (a database error can echo values).
    logger.warn("mailbox sync of a folder failed", { workspaceId: ctx.workspaceId, folder: folder.folder, status: err instanceof GraphError ? err.status : null });
  }
  if (counts.skipped > 0) logger.warn("mailbox sync skipped messages it could not store", { workspaceId: ctx.workspaceId, folder: folder.folder, skipped: counts.skipped });
  await scoped.mailboxSyncState.update({
    where: { id: state.id },
    data: { lastSyncedAt: now, lastStatus: error === null ? "ok" : "failed", lastError: error, messagesSeen: counts.seen, messagesLinked: counts.linked },
  });
  return { folder: folder.folder, ok: error === null, seen: counts.seen, linked: counts.linked, skipped: counts.skipped, error };
}
