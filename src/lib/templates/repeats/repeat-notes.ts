import { AGREEMENT_PRINTS_WHEN } from "@/lib/templates/agreement/agreement-prints-when";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";

// Who the people of each list are, said under the choice of what a section prints for.
export const REPEAT_NOTES: Record<SectionRepeat, string> = {
  directors: "Every director, unless someone picks fewer when the document is made. Repeated sections for directors that follow each other print together, person by person.",
  shareholders: "Every shareholder, unless someone picks fewer when the document is made. Repeated sections for shareholders that follow each other print together, person by person.",
  contacts: "Whoever makes the document picks the people. Sections with the same name share one list.",
  officers: "Whoever makes the document picks the people, from the officers who hold these posts.",
  resolutions: "One for each resolution typed when the document is made.",
  signers: "The signers chosen on the agreement. " + AGREEMENT_PRINTS_WHEN,
  authorisedRepresentatives: "The authorised representatives chosen on the agreement. " + AGREEMENT_PRINTS_WHEN,
};
