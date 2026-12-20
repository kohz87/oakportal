// The notification settings (Oakcloud parseFormNotificationSettings). Recipient emails are trimmed, lower-cased, deduped and
// kept only when they look like an email. attachmentMode is "link_only" when stored so, else "attachments". enabled is the
// Oakportal switch staffEmailEnabled: only a stored true turns staff mail on, so imported forms stay off.
import type { NotificationSettings } from "@/lib/forms/settings/form-settings";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readEnum } from "@/lib/forms/read-json/read-enum";
import { readStringList } from "@/lib/forms/read-json/read-string-list";

const NO_LIMIT = Number.POSITIVE_INFINITY;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ATTACHMENT_MODES = ["attachments", "link_only"] as const;

export function readNotificationSettings(s: unknown): NotificationSettings {
  const notifications = asJsonRecord(asJsonRecord(s).notifications);
  const emails = readStringList(notifications.completionRecipientEmails, {
    maxItems: NO_LIMIT,
    maxLength: NO_LIMIT,
    dedupe: true,
    lower: true,
  });
  return {
    completionRecipientEmails: emails.filter((email) => EMAIL.test(email)),
    attachmentMode: readEnum(notifications.attachmentMode, ATTACHMENT_MODES, "attachments"),
    enabled: notifications.staffEmailEnabled === true,
  };
}
