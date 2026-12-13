import { signersAhead } from "@/server/esigning/signers-ahead";
import { waitingForText } from "@/server/esigning/waiting-for-text";
import type { EnvelopeRecipientView } from "./envelope-types";

// The short note under a signer's name: what is holding them up. How their link reached them is what the status pill says, and signed
// and viewed times have their own columns, so a signer who has a link has no note. A queued signer names who must sign first; in a
// parallel envelope nobody is ahead of anybody.
export function recipientDetailText(recipient: EnvelopeRecipientView, all: readonly EnvelopeRecipientView[], mode: string): string | null {
  if (recipient.accessCodeLocked) return "Locked out after wrong access codes";
  if (recipient.declinedAt) return recipient.declineReason ?? "Declined";
  if (recipient.signedAt || recipient.viewedAt || recipient.status !== "QUEUED") return null;
  return waitingForText(signersAhead(recipient, all, mode).map((other) => other.name)) ?? "Link not sent yet";
}
