import { samplePerson } from "@/lib/templates/repeats/sample-person";
import type { RepeatPerson } from "@/lib/templates/repeats/to-repeat-rows";

// The made-up signers and authorised representatives the preview of an engagement letter prints.
export const SAMPLE_AGREEMENT_PEOPLE: { signers: RepeatPerson[]; authorisedRepresentatives: RepeatPerson[] } = {
  signers: [samplePerson("signers", 1), samplePerson("signers", 2)],
  authorisedRepresentatives: [samplePerson("authorisedRepresentatives", 1), samplePerson("authorisedRepresentatives", 2)],
};
