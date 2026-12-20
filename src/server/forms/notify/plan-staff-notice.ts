import { z } from "zod";
import type { FormSettings } from "@/lib/forms/settings/form-settings";

// Whether a staff notice goes out for a form, to whom, and with what attachments. It sends only when staff have switched it on in Oakportal
// (notifications.enabled, stored as staffEmailEnabled). Imported recipients alone never send. Recipients are trimmed, lower-cased, de-duplicated
// and must be valid addresses.
export function planStaffNotice(settings: FormSettings): { send: boolean; recipients: string[]; mode: "attachments" | "link_only" } {
  const seen = new Set<string>();
  const recipients: string[] = [];
  for (const raw of settings.notifications.completionRecipientEmails) {
    const email = raw.trim().toLowerCase();
    if (seen.has(email) || !z.email().safeParse(email).success) continue;
    seen.add(email);
    recipients.push(email);
  }
  const send = settings.notifications.enabled === true && recipients.length > 0;
  const mode = settings.notifications.attachmentMode === "link_only" ? "link_only" : "attachments";
  return { send, recipients, mode };
}
