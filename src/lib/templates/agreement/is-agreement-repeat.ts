import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";

// True for a list that is chosen on the agreement (its signers and authorised representatives), so nobody picks it when a document is made or
// ticks it in one.
export function isAgreementRepeat(repeat: SectionRepeat | null | undefined): repeat is "signers" | "authorisedRepresentatives" {
  return repeat === "signers" || repeat === "authorisedRepresentatives";
}
