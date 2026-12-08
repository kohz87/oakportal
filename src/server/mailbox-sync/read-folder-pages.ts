import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { graphPages } from "@/lib/graph/graph-pages";
import { isOwnValueError } from "./is-own-value-error";
import { isTargetUnchanged } from "./is-target-unchanged";
import { MAIL_PAGE_SIZE } from "./mailbox-sync-constants";
import { matchedCompanyIds } from "./matched-company-ids";
import type { MailMessage, RawMailMessage } from "./mail-message";
import { normaliseMailMessage } from "./normalise-mail-message";
import type { MailboxTarget } from "./mailbox-target";
import { storeMailMessage } from "./store-mail-message";

// Reads one folder's delta from a path or a saved link, page by page. After each page is stored the place is saved (a nextLink while the
// round runs, the deltaLink when it ends), so a big first sync carries on from there. The counts are added to as it goes, so a read that
// fails part way still reports what it stored. Before the place is saved the mailbox settings are read again: when the mailbox was changed
// or Read email was switched off (or the saved place was reset), the round stops (false) without saving anything more. A message that
// cannot be stored because of its own values is skipped (counted). Any other failure (a lost connection) ends the round with the error and
// does not save that page's place, so the next run reads the page again; the link table stops duplicates.
// https://learn.microsoft.com/en-us/graph/api/message-delta (Prefer: odata.maxpagesize; nextLink until deltaLink)
export async function readFolderPages(
  ctx: Ctx,
  target: MailboxTarget,
  token: string,
  stateId: string,
  start: string,
  book: ReadonlyMap<string, readonly string[]>,
  counts: { seen: number; linked: number; skipped: number },
): Promise<boolean> {
  const scoped = getScopedDb(ctx);
  for await (const page of graphPages<RawMailMessage>(token, start, { headers: { Prefer: "odata.maxpagesize=" + MAIL_PAGE_SIZE } })) {
    // Fetching a page is the slow step: the settings are read again when it arrives, so nothing of it is stored once the mailbox was changed
    // or Read email switched off meanwhile (this also covers the first page of the next folder and of a restart).
    if (!(await isTargetUnchanged(ctx, target))) return false;
    const failed: { message: MailMessage; companyIds: string[] }[] = [];
    for (const raw of page.items) {
      const message = normaliseMailMessage(raw);
      if (!message) continue;
      counts.seen++;
      const companyIds = matchedCompanyIds(message, book);
      if (companyIds.length === 0) continue;
      try {
        counts.linked += await storeMailMessage(ctx, target, message, companyIds);
      } catch (err) {
        if (isOwnValueError(err)) counts.skipped++;
        else failed.push({ message, companyIds });
      }
    }
    // A message that failed for another reason gets one more try once the rest of the page is in. If it fails again the round ends here.
    for (const { message, companyIds } of failed) {
      try {
        counts.linked += await storeMailMessage(ctx, target, message, companyIds);
      } catch (err) {
        if (!isOwnValueError(err)) throw err;
        counts.skipped++;
      }
    }
    // Read again before the place is saved: the settings may have changed while the page was stored.
    if (!(await isTargetUnchanged(ctx, target))) return false;
    // updateMany: when the saved place was reset (the row is gone) nothing is written and the round stops.
    const saved = await scoped.mailboxSyncState.updateMany({ where: { id: stateId }, data: { deltaLink: page.nextLink ?? page.deltaLink } });
    if (saved.count === 0) return false;
  }
  return true;
}
