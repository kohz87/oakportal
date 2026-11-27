import { formatRelativeDateTime } from "@/lib/time/format";
import type { EnvelopeRecipientView } from "./envelope-types";

// The short line under a signer: when they signed, declined or viewed, or what they are waiting for.
export function recipientDetailText(recipient: EnvelopeRecipientView): string {
  if (recipient.accessCodeLocked) return "Locked out after wrong access codes";
  if (recipient.signedAt) return "Signed " + formatRelativeDateTime(recipient.signedAt);
  if (recipient.declinedAt) return recipient.declineReason ?? "Declined";
  if (recipient.viewedAt) return "Viewed " + formatRelativeDateTime(recipient.viewedAt);
  if (recipient.status === "QUEUED") return "Waiting for an earlier signer";
  return "Link sent";
}
