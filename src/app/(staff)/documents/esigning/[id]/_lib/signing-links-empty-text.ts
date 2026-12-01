import type { EnvelopeRecipientView } from "./envelope-types";

// What the Signing links card says when there is no link to copy. A signer who was sent a link but has none stored here (it went
// by email, or was sent before links were kept) is not "no links are open": say so, and say what to do.
export function signingLinksEmptyText(recipients: readonly EnvelopeRecipientView[]): { title: string; description: string } {
  const waiting = recipients.filter((recipient) => recipient.type === "SIGNER" && (recipient.status === "NOTIFIED" || recipient.status === "VIEWED")).length;
  if (waiting === 1) {
    return {
      title: "No link to copy",
      description: "This signer was sent their link, but no copy is kept here. Use Fix email and resend in the More menu to send a fresh link.",
    };
  }
  if (waiting > 1) {
    return {
      title: "No links to copy",
      description: "These signers were sent their links, but no copies are kept here. Use Fix email and resend in the More menu to send fresh links.",
    };
  }
  return { title: "No links are open", description: "Links appear here once the first signers are notified." };
}
