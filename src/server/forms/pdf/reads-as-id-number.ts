import { checkNricFin } from "@/lib/crypto/id-number/check-nric-fin";

// The check letters an M-series FIN can end in, under every published version of its rule (which version is right is not confirmed).
const M_LETTERS = "JKLMNPQRTUWX";

// Decides whether a letter, seven digits and a letter found in a file name are an ID number, or only look like one across ordinary words
// ("Statements 2026 001 final"). With the right check letter they are, whatever stands beside them. The M series has no confirmed check
// letter, so there two words that merely end and begin beside the digits ("AGM 2026 001 notice") do not count. With a wrong check letter
// they count only when they stand by themselves, so that codes such as a UUID keep their text.
export function readsAsIdNumber(input: {
  /** The nine characters, without what splits them. */
  number: string;
  /** The character on either side, "" at an end of the text. */
  before: string;
  after: string;
  /** Whether a space stands between the first letter and the digits, and between the digits and the last letter. */
  spaceAfterFirst: boolean;
  spaceBeforeLast: boolean;
}): boolean {
  const { number, before, after } = input;
  const endsWord = /[a-z]/i.test(before) && input.spaceAfterFirst;
  const beginsWord = /[a-z0-9]/i.test(after) && input.spaceBeforeLast;
  const checked = /^m/i.test(number) ? M_LETTERS.includes(number.slice(-1).toUpperCase()) && !(endsWord && beginsWord) : checkNricFin(number) !== null;
  return checked || (!/[a-z0-9]/i.test(after) && !/\d/.test(before) && !endsWord);
}
