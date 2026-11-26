import { EXTRACTION_TEXT_LIMIT } from "@/server/intake/extraction/extraction-constants";
import { maskIdNumbers } from "@/server/intake/extraction/mask-id-numbers";
import { MAX_CONTEXT_CHARS } from "./financial-constants";
import { maskSpacedIdNumbers } from "./mask-spaced-id-numbers";

// Masks ID numbers in the document text and in the staff note before either goes to the model. Each is masked before
// it is cut, so a number cannot escape by being split at the cut.
export function maskFinancialInput(rawText: string, note: string | null): { text: string; note: string | null } {
  const text = maskSpacedIdNumbers(maskIdNumbers(rawText)).slice(0, EXTRACTION_TEXT_LIMIT);
  const masked = note ? maskSpacedIdNumbers(maskIdNumbers(note)).slice(0, MAX_CONTEXT_CHARS) : null;
  return { text, note: masked };
}
