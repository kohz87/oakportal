import { endSentence } from "@/lib/labels/end-sentence";
import { joinNames } from "@/lib/labels/join-names";
import type { EnvelopeRecipientView } from "./envelope-types";

type Signer = Pick<EnvelopeRecipientView, "id" | "name" | "type" | "status" | "requiresAccessCode">;

// Said of a sent envelope whose signers need a one-time code where email is not set up: who cannot get it, and what can be done. Null when nobody waits for one.
// selfId: the signer who is signed in here and signs from this page, without a code.
export function codeWithoutEmail(recipients: readonly Signer[], selfId: string | null): string | null {
  const signers = recipients.filter((recipient) => recipient.type === "SIGNER");
  const stuck = signers.filter((signer) => signer.requiresAccessCode && signer.id !== selfId && !["SIGNED", "DECLINED"].includes(signer.status));
  if (stuck.length === 0) return null;
  const isSigned = signers.some((signer) => signer.status === "SIGNED");
  return (
    endSentence(joinNames(stuck.map((signer) => signer.name)) + " can’t open this envelope: it asks for a one-time code by email, and email is not set up here") +
    " Void it, press “Copy as new draft”, and choose “Signing link only” in the draft." +
    (isSigned ? " Whoever has signed signs again." : "") +
    " Or have email set up: the links then work as they are."
  );
}
