import { MAIL_SELECT_FIELDS } from "./mailbox-sync-constants";

// The first request of a round for one folder: only the selected fields, and only mail received since the look-back began.
// $filter=receivedDateTime ge {value} is the one filter message delta supports. Learn says a filtered delta returns at most 5,000
// messages, so a long look-back on a very busy mailbox can come up short.
// https://learn.microsoft.com/en-us/graph/api/message-delta
// https://learn.microsoft.com/en-us/graph/delta-query-messages
export function deltaStartPath(mailbox: string, graphFolder: string, lookbackDays: number, now: Date): string {
  const since = new Date(now.getTime() - lookbackDays * 24 * 60 * 60 * 1000).toISOString();
  return (
    "/users/" + encodeURIComponent(mailbox) + "/mailFolders/" + graphFolder + "/messages/delta" +
    "?$select=" + MAIL_SELECT_FIELDS.join(",") + "&$filter=receivedDateTime ge " + since
  );
}
