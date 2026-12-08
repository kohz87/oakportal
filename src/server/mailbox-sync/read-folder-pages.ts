import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { graphPages } from "@/lib/graph/graph-pages";
import { MAIL_PAGE_SIZE } from "./mailbox-sync-constants";
import { matchedCompanyIds } from "./matched-company-ids";
import type { MailMessage, RawMailMessage } from "./mail-message";
import { normaliseMailMessage } from "./normalise-mail-message";
import type { MailboxTarget } from "./mailbox-target";
import { storeMailMessage } from "./store-mail-message";

// Reads one folder's delta from a path or a saved link, page by page. After each page is stored the place is saved (a nextLink while the
// round runs, the deltaLink when it ends), so a big first sync carries on from there. The counts are added to as it goes, so a read that fails part way still reports what it stored. A message that cannot be stored even on a second try is skipped.
// https://learn.microsoft.com/en-us/graph/api/message-delta (Prefer: odata.maxpagesize; nextLink until deltaLink)
export async function readFolderPages(
  ctx: Ctx,
  target: MailboxTarget,
  token: string,
  stateId: string,
  start: string,
  book: ReadonlyMap<string, readonly string[]>,
  counts: { seen: number; linked: number; skipped: number },
): Promise<void> {
  const scoped = getScopedDb(ctx);
  for await (const page of graphPages<RawMailMessage>(token, start, { headers: { Prefer: "odata.maxpagesize=" + MAIL_PAGE_SIZE } })) {
    const failed: { message: MailMessage; companyIds: string[] }[] = [];
    for (const raw of page.items) {
      const message = normaliseMailMessage(raw);
      if (!message) continue;
      counts.seen++;
      const companyIds = matchedCompanyIds(message, book);
      if (companyIds.length === 0) continue;
      try {
        counts.linked += await storeMailMessage(ctx, target, message, companyIds);
      } catch {
        failed.push({ message, companyIds });
      }
    }
    // A message that could not be stored gets one more try once the rest of the page is in. If it fails again it is skipped (counted, never
    // logged), so one unstorable message cannot hold the folder at this page for ever.
    for (const { message, companyIds } of failed) {
      try {
        counts.linked += await storeMailMessage(ctx, target, message, companyIds);
      } catch {
        counts.skipped++;
      }
    }
    await scoped.mailboxSyncState.update({ where: { id: stateId }, data: { deltaLink: page.nextLink ?? page.deltaLink } });
  }
}
