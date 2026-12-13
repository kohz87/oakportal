import { signersAhead } from "@/server/esigning/signers-ahead";
import { waitingForText } from "@/server/esigning/waiting-for-text";
import type { EnvelopeRecipientView } from "./envelope-types";

// What one signer's row in the Signers list can do now. Every signer gets a row; nobody drops out.
export type SigningLinkRowState =
  | { kind: "copy" }
  | { kind: "signed" }
  | { kind: "declined" }
  | { kind: "waiting"; text: string }
  | { kind: "unavailable"; recovery: "new-link" | "after-next-signature" | "void" };

type RowSigner = Pick<EnvelopeRecipientView, "id" | "name" | "type" | "status" | "signingOrder" | "signingGroup" | "linkAvailable">;

// A queued signer names the signers who must sign before them. Sequential: lower step. Mixed: an earlier group (a null group is A).
// Parallel: nobody is ahead. A waiting signer with a stored link can copy it; one without has a recovery action. A queued signer with
// nobody ahead gets a link at the next signature, so voiding is advised only when no other signer can sign.
export function signingLinkRowState(recipient: RowSigner, all: readonly RowSigner[], mode: string): SigningLinkRowState {
  if (recipient.status === "SIGNED") return { kind: "signed" };
  if (recipient.status === "DECLINED") return { kind: "declined" };
  if (recipient.status === "NOTIFIED" || recipient.status === "VIEWED") {
    return recipient.linkAvailable ? { kind: "copy" } : { kind: "unavailable", recovery: "new-link" };
  }
  const ahead = signersAhead(recipient, all, mode);
  const waiting = waitingForText(ahead.map((other) => other.name));
  if (waiting === null) {
    const someoneCanSign = all.some(
      (other) => other.type === "SIGNER" && other.id !== recipient.id && (other.status === "NOTIFIED" || other.status === "VIEWED"),
    );
    return { kind: "unavailable", recovery: someoneCanSign ? "after-next-signature" : "void" };
  }
  return { kind: "waiting", text: waiting };
}
