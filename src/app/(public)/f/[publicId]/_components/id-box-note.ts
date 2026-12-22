import { checkNricFin } from "@/lib/crypto/id-number/check-nric-fin";
import { normalizeIdNumber } from "@/lib/crypto/id-number/normalize-id-number";
import { ID_NUMBER_MESSAGE } from "@/server/forms/id-number-messages";

// What an ID box says when the person leaves it: the check-letter reason for a Singapore number of the right shape with a wrong
// letter (only where the question asks for one), nothing for a right, partly typed or empty one.
export function idBoxNote(value: string, checksLetter: boolean): string | null {
  const text = normalizeIdNumber(value);
  const wrong = checksLetter && /^[STFG]\d{7}[A-Z]$/.test(text) && checkNricFin(text) === null;
  return wrong ? ID_NUMBER_MESSAGE["check-letter"] : null;
}
