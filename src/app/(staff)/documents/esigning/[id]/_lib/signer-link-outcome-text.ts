import { endSentence } from "@/lib/labels/end-sentence";
import type { SignerLinkDelivery } from "@/server/esigning/deliver-signer-link";

// The line under the fix-email dialog or a row's action, for one delivery. Never says "sent" unless the mail went out, and offers a
// copy whenever the link changed and may not have reached the signer. Plain sentences: no codes, no setting names.
export function signerLinkOutcomeText(result: SignerLinkDelivery & { changed: boolean }): {
  message: string;
  warning: boolean;
  copy?: { recipientId: string; label: string };
} {
  const saved = result.changed ? "Email saved. " : "";
  const dead = result.oldLinkDead ? " The old link no longer works." : "";
  const label = (result.oldLinkDead ? "Copy new link for " : "Copy link for ") + result.name;
  const copy = { recipientId: result.recipientId, label };
  switch (result.kind) {
    case "emailed":
      return { message: saved + "A link was emailed to " + result.name + " at " + (result.email ?? "") + ".", warning: false };
    case "maybe_sent":
      return {
        message: saved + "The email to " + result.name + " may have been sent: check the Sent Items of the shared mailbox before sending again." + dead,
        warning: true,
        ...(result.newLink ? { copy } : {}),
      };
    case "failed": {
      if (result.byEmail) {
        const why = result.reason ? "No email was sent. " + result.reason : "The email to " + result.name + " could not be sent.";
        const stillWorks = result.oldLinkWorks ? " The link they already have still works." : "";
        return { message: saved + why + dead + stillWorks, warning: true, ...(result.newLink ? { copy } : {}) };
      }
      return {
        message: saved + "The link for " + result.name + " is not ready." + (result.reason ? " " + result.reason : "") + dead,
        warning: true,
        ...(result.newLink ? { copy } : {}),
      };
    }
    case "share":
      if (result.mailOff) {
        return {
          message: saved + "Nothing was emailed: email is not set up here." + dead + " Copy the link and send it to " + result.name + " yourself.",
          warning: true,
          copy,
        };
      }
      return {
        message: saved + endSentence("No email is sent for " + result.name) + dead + " Copy the link and send it yourself.",
        warning: result.oldLinkDead,
        copy,
      };
    case "not_waiting":
      if (result.nobodyAhead) return { message: saved + "Their link has not been sent yet, so nothing was sent.", warning: false };
      return {
        message:
          saved +
          "It is not " + result.name + "'s turn to sign yet, so nothing was sent. " +
          (result.byEmail && !result.mailOff ? "They are emailed their link when their turn comes." : "Copy their link from the Signers list when their turn comes."),
        warning: false,
      };
  }
}
