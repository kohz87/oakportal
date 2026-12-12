import { formatRelativeDateTime } from "@/lib/time/format";
import type { EnvelopeRecipientView } from "./envelope-types";

// The short line under a signer: when they signed, declined or viewed, or what they are waiting for.
// linkOnly: no email went to this signer (staff share the link, or email is not set up here).
export function recipientDetailText(recipient: EnvelopeRecipientView, linkOnly = false): string {
  if (recipient.accessCodeLocked) return "Locked out after wrong access codes";
  if (recipient.signedAt) return "Signed " + formatRelativeDateTime(recipient.signedAt);
  if (recipient.declinedAt) return recipient.declineReason ?? "Declined";
  if (recipient.viewedAt) return "Viewed " + formatRelativeDateTime(recipient.viewedAt);
  if (recipient.status === "QUEUED") return "Waiting for an earlier signer";
  return linkOnly ? "Link ready to share" : "Link sent";
}
