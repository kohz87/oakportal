import { isIdNumberKey } from "@/lib/crypto/id-number/is-id-number-key";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";

// The shared values that may be kept in the browser: ID numbers never are, whether the question is named for one or the
// person typed an NRIC/FIN-shaped number into another box.
export function wizardSessionValues(values: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(values).filter(([key, value]) => !isIdNumberKey(key) && maskIdText(value) === value));
}
