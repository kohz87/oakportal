import { DEAD_LINK_TEXT, DEAD_LINK_TITLE } from "@/lib/labels/dead-link-text";
import type { SigningPageState } from "@/server/esigning/public/signing-page-state";

export interface FinishedFacts {
  state: SigningPageState;
  signed: boolean;
  senderName: string | null;
  copyByEmail: boolean;
  linkByEmail: boolean;
  senderToldOfDecline: boolean;
}

// The title and sentence for a signer's finished page. A promise is made only when the sending code plans it
// (copyByEmail, linkByEmail, senderToldOfDecline); otherwise the page says how to get what the signer needs. The sender
// is named only when the caller has the name (senderName), and the reason for an ended envelope is never named.
export function finishedText(f: FinishedFacts): [title: string, text: string] {
  const who = f.senderName ?? "the person who sent it";
  const Who = f.senderName ?? "The person who sent it";
  switch (f.state) {
    case "signed":
      return ["You have signed", f.copyByEmail ? "We will email you a copy when everyone has signed." : `To get a copy once everyone has signed, ask ${who}.`];
    case "waiting":
      return ["It is not your turn yet", f.linkByEmail ? "We will email your link when it is your turn." : `${Who} will send you the link to sign with when it is your turn.`];
    case "completed":
      return [
        "All signatures are in",
        f.copyByEmail
          ? `This document is complete. If your copy has not arrived by email, ask ${who}.`
          : `This document is complete. To get a copy, ask ${who}.`,
      ];
    case "declined-by-you":
      return [
        "You declined to sign",
        f.senderToldOfDecline
          ? `Your decline is recorded. ${Who} has been told.`
          : `Your decline is recorded. To make sure it is seen, contact ${who}.`,
      ];
    case "declined":
      return f.signed
        ? ["Your signature is recorded", `This document was not completed because another signer declined to sign. Ask ${who} if you have questions.`]
        : ["This document was declined", `No one can sign it now. Ask ${who} if you have questions.`];
    case "voided":
      return f.signed
        ? ["Your signature is recorded", `This document was cancelled before it was completed. Ask ${who} if you have questions.`]
        : ["This document was cancelled", `Ask ${who} if you still need to sign.`];
    case "expired":
      return f.signed
        ? ["Your signature is recorded", `This document expired before everyone had signed, so it was not completed. Ask ${who} if it still needs to be signed.`]
        : ["This link has expired", `Ask ${who} for a new link.`];
    default:
      return [DEAD_LINK_TITLE, DEAD_LINK_TEXT];
  }
}
