import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";

// What a section repeats for, in words.
export const REPEAT_LABELS: Record<SectionRepeat, string> = {
  directors: "each director",
  shareholders: "each shareholder",
  contacts: "each contact picked",
  officers: "each officer picked",
  resolutions: "each resolution",
  signers: "each signer of the agreement",
  authorisedRepresentatives: "each authorised representative of the agreement",
};
