import type { MailSender } from "./mail-types";

// Who a mail says it is from: "Priya Nair at Kopi & Co", either part alone, or null when neither is known. No stand-in firm
// name is ever made up: a mail then words its first line without a sender.
export function senderLabel(sender: MailSender): string | null {
  if (sender.senderName && sender.firmName) return sender.senderName + " at " + sender.firmName;
  return sender.senderName ?? sender.firmName;
}
