import { decryptIdNumber } from "@/lib/crypto/id-number/decrypt-id-number";
import { ValidationError } from "@/lib/errors";

// The full ID numbers for the people a document lists, by target key. The only generation import of decryptIdNumber. A value that
// cannot be read fails the item with a message that names no value.
export function loadFullIdNumbers(targets: readonly { key: string; encrypted: string }[]): ReadonlyMap<string, string> {
  const numbers = new Map<string, string>();
  for (const target of targets) {
    try {
      numbers.set(target.key, decryptIdNumber(target.encrypted));
    } catch {
      throw new ValidationError("An ID number could not be read. Check it on the person's record, then generate again.");
    }
  }
  return numbers;
}
