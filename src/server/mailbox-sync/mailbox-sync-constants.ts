// What the shared-mailbox sync reads and may do.

// The folders read, with the name Graph accepts for each. "folder" is what MailboxSyncState stores.
// https://learn.microsoft.com/en-us/graph/api/resources/mailfolder (well-known folder names)
export const MAILBOX_FOLDERS = [
  { folder: "inbox", graphName: "inbox" },
  { folder: "sentitems", graphName: "sentitems" },
] as const;

export type MailboxFolderName = (typeof MAILBOX_FOLDERS)[number]["folder"];

// Only what is kept. No body, no preview, no attachments are ever asked for.
export const MAIL_SELECT_FIELDS = ["internetMessageId", "subject", "from", "toRecipients", "ccRecipients", "receivedDateTime", "sentDateTime", "webLink", "conversationId"] as const;

// Messages per page asked of Graph (Prefer: odata.maxpagesize).
export const MAIL_PAGE_SIZE = 50;

// What the background job may do: read the communication list and write emails into it.
export const MAILBOX_SYSTEM_GRANTS: readonly string[] = ["communication:read", "communication:create"];

// Column limits of Communication and MailboxMessageLink (a longer value is cut or left out, so one odd message cannot stop the sync).
export const MAX_MESSAGE_ID_LENGTH = 998;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_WEB_URL_LENGTH = 2048;
export const MAX_SUBJECT_LENGTH = 998;
export const MAX_THREAD_ID_LENGTH = 1024;
export const MAX_RECIPIENTS = 100;

// How far apart (either way) the send time on a Communication row the app wrote and the sent time of its Sent Items copy may be.
export const SENT_MATCH_WINDOW_MS = 10 * 60 * 1000;

// The note the Communication body holds: the model needs one and no mail content is kept.
export const MAIL_BODY_NOTE = "";

// Short texts for the last outcome (shown on the Communication page).
export const FORBIDDEN_TEXT = "The app may not read this mailbox. Check the Exchange access for the shared mailbox.";
export const FAILED_TEXT = "The sync could not finish.";
export const STOPPED_TEXT = "The sync stopped because the mailbox settings were changed. The new settings are used next time.";
