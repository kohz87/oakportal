import { addressOf } from "./address-of";
import { clipText } from "./clip-text";
import { dateOf } from "./date-of";
import { MAX_MESSAGE_ID_LENGTH, MAX_SUBJECT_LENGTH, MAX_THREAD_ID_LENGTH } from "./mailbox-sync-constants";
import type { MailMessage, RawMailMessage } from "./mail-message";
import { safeWebLink } from "./safe-web-link";

// One delta item as the sync keeps it, or null for a removed item (deleting mail in Outlook never deletes the record) and for one without a
// usable internet message id. Values are cut to the column lengths, so one odd message cannot make a run fail at the same page every time.
export function normaliseMailMessage(raw: RawMailMessage): MailMessage | null {
  if (raw["@removed"] !== undefined) return null;
  const internetMessageId = typeof raw.internetMessageId === "string" ? raw.internetMessageId.replaceAll("\u0000", "").trim() : "";
  if (internetMessageId === "" || internetMessageId.length > MAX_MESSAGE_ID_LENGTH) return null;
  const recipients = [...(raw.toRecipients ?? []), ...(raw.ccRecipients ?? [])].map(addressOf).filter((address): address is string => address !== null);
  return {
    internetMessageId,
    subject: clipText(raw.subject, MAX_SUBJECT_LENGTH),
    from: addressOf(raw.from),
    recipients: [...new Set(recipients)],
    sentAt: dateOf(raw.sentDateTime) ?? dateOf(raw.receivedDateTime),
    webLink: safeWebLink(raw.webLink),
    conversationId: clipText(raw.conversationId, MAX_THREAD_ID_LENGTH),
  };
}
