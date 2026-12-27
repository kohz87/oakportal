import { endSentence } from "@/lib/labels/end-sentence";
import type { FinishPhase } from "@/server/esigning/public/load-signer-finish";

export interface FinishTextInput {
  phase: FinishPhase;
  othersLeft: number;
  copyByEmail: boolean;
  senderName: string | null;
}

// The words under "You have signed". A promise to email is made only when the sending code plans one (copyByEmail).
// A failure to make the files never blames the signer.
export function finishText(input: FinishTextInput): { others: string; next: string } {
  const who = input.senderName ?? "the person who sent it";
  const others =
    input.othersLeft === 0
      ? "Everyone has signed"
      : input.othersLeft === 1
        ? "1 other person still to sign"
        : input.othersLeft + " other people still to sign";
  switch (input.phase) {
    case "waiting":
      return {
        others,
        next: input.copyByEmail
          ? "We will email you a copy when everyone has signed."
          : endSentence("To get a copy once everyone has signed, come back to this link or ask " + who),
      };
    case "preparing":
      return {
        others,
        next: "The signed files are being made. This page updates by itself." + (input.copyByEmail ? " We will email you a copy too." : ""),
      };
    case "ready":
      return {
        others,
        next: input.copyByEmail ? "Download your copy below. A copy is also sent by email." : "Download your copy below.",
      };
    case "failed":
      return {
        others,
        next: "The signed files are not ready yet. We will try again. Your signature is recorded and you do not need to do anything.",
      };
    case "unavailable":
      return { others, next: "The signed files could not be made here. Your signature is recorded. Ask " + who + " for a copy." };
  }
}
