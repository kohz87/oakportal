import type { EnvelopeRecipientView } from "./envelope-types";

// What one signer's row in Signing links shows now. Every signer gets a row; nobody drops out.
export type SigningLinkRowState =
  | { kind: "copy" }
  | { kind: "signed" }
  | { kind: "declined" }
  | { kind: "waiting"; text: string }
  | { kind: "unavailable"; recovery: "new-link" | "after-next-signature" | "void" };

type RowSigner = Pick<EnvelopeRecipientView, "id" | "name" | "type" | "status" | "signingOrder" | "signingGroup" | "linkAvailable">;

const GROUP_RANK: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };

// A queued signer names the signers who must sign before them. Sequential: lower step. Mixed: an earlier group (a null group is A).
// Parallel: nobody is ahead. A waiting signer with a stored link can copy it; one without has a recovery action. A queued signer with
// nobody ahead gets a link at the next signature, so voiding is advised only when no other signer can sign.
export function signingLinkRowState(recipient: RowSigner, all: readonly RowSigner[], mode: string): SigningLinkRowState {
  if (recipient.status === "SIGNED") return { kind: "signed" };
  if (recipient.status === "DECLINED") return { kind: "declined" };
  if (recipient.status === "NOTIFIED" || recipient.status === "VIEWED") {
    return recipient.linkAvailable ? { kind: "copy" } : { kind: "unavailable", recovery: "new-link" };
  }
  const open = all.filter(
    (other) => other.type === "SIGNER" && other.id !== recipient.id && other.status !== "SIGNED" && other.status !== "DECLINED",
  );
  const rank = (other: RowSigner) => GROUP_RANK[other.signingGroup ?? "A"] ?? 0;
  let ahead: RowSigner[] = [];
  if (mode === "SEQUENTIAL") ahead = open.filter((other) => (other.signingOrder ?? 0) < (recipient.signingOrder ?? 0));
  if (mode === "MIXED") ahead = open.filter((other) => rank(other) < rank(recipient));
  if (ahead.length === 0) {
    const someoneCanSign = open.some((other) => other.status === "NOTIFIED" || other.status === "VIEWED");
    return { kind: "unavailable", recovery: someoneCanSign ? "after-next-signature" : "void" };
  }
  const names = ahead.map((other) => other.name);
  const last = names[names.length - 1] ?? "";
  const earlier = names.slice(0, -1);
  const joined = earlier.length > 0 ? earlier.join(", ") + " and " + last : last;
  return { kind: "waiting", text: "Waiting for " + joined };
}
