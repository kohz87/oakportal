import type { SectionRepeat } from "./oak-node-schemas";

// What one entry of a repeated section is called in its fields: {{director.name}} in a section for each director. "item" holds the
// questions answered for each person ({{item.shares}}). They are filled from the list, so they are never questions of the whole template.
export const REPEAT_ITEM_NAMES: Record<SectionRepeat, readonly string[]> = {
  directors: ["director", "item"],
  shareholders: ["shareholder", "item"],
  contacts: ["contact", "item"],
  officers: ["officer", "item"],
  resolutions: ["resolution"],
  signers: ["signer", "item"],
  authorisedRepresentatives: ["authorisedRepresentative", "item"],
};
