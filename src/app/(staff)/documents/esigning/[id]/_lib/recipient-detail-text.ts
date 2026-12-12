import { signersAhead } from "@/server/esigning/signers-ahead";
import { waitingForText } from "@/server/esigning/waiting-for-text";
import type { EnvelopeRecipientView } from "./envelope-types";

// The short note under a signer's name: what is holding them up, or how their link reached them. Signed and viewed times have
// their own columns, so a signer who has signed or viewed has no note. A queued signer names who must sign first; in a parallel
// envelope nobody is ahead of anybody. linkOnly: no email went to this signer (staff share the link, or email is not set up).
export function recipientDetailText(
  recipient: EnvelopeRecipientView,
  all: readonly EnvelopeRecipientView[],
  mode: string,
  linkOnly = false,
): string | null {
  if (recipient.accessCodeLocked) return "Locked out after wrong access codes";
  if (recipient.declinedAt) return recipient.declineReason ?? "Declined";
  if (recipient.signedAt || recipient.viewedAt) return null;
  if (recipient.status === "QUEUED") {
    return waitingForText(signersAhead(recipient, all, mode).map((other) => other.name)) ?? "Link not sent yet";
  }
  return linkOnly ? "Link ready to share" : "Link sent";
}
