import { ValidationError } from "@/lib/errors";
import { replaceIdNumbers } from "@/lib/crypto/id-number/replace-id-numbers";

// A masked ID number as the screens show it: S••••567A (first character and last four), or the bare mask ••••.
const MASKED_TOKEN = /(?:[A-Za-z0-9](?=••••[A-Za-z0-9]{4}(?![A-Za-z0-9])))?••••(?:[A-Za-z0-9]{4}(?![A-Za-z0-9]))?/g;
const RETYPE = "Retype the ID number in full";

// The value the person saved, with every masked ID number in it replaced by the stored original it stands for ("Tan S••••345D
// Trading Pte" becomes "Tan S8812345D Trading Pte"). A value with no masked token is the person's own and comes back as typed.
// A masked token with no stored original, or one that two different stored numbers share (S1234567D and S7654567D both show as
// S••••567D) cannot be put back, and the save is refused: the person has to type the number in full.
export function restoreMaskedIdNumbers(typed: string, stored: string | null): string {
  if (!typed.includes("••••")) return typed;
  const originals = new Map<string, string[]>();
  if (stored !== null) replaceIdNumbers(stored, (original, masked) => originals.set(masked, [...(originals.get(masked) ?? []), original]));
  return typed.replace(MASKED_TOKEN, (token) => {
    const found = originals.get(token) ?? originals.get(token.toUpperCase());
    const first = found?.[0];
    if (first === undefined || found!.some((original) => original !== first)) throw new ValidationError(RETYPE);
    return first;
  });
}
