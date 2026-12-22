import { accentedWordPattern as word } from "./accented-word-pattern";
import { getRegisterKey } from "./get-register-key";
import { ACCENTED_LETTERS } from "./register-accent-letters";

const MARKS = "[^A-Z0-9&" + ACCENTED_LETTERS + "]*";

// The cheap first test for a register row, as a regular expression for a match on the row's name in capitals: a possible match starts
// with the key's first letter and then (marks and spaces allowed between) its second letter, SINGAPORE, S'PORE or "&" (a key of
// one character needs only that character). THE, SINGAPORE and S'PORE may come before that (they come off a registered name), and
// a name may start with "&". Accented letters count as their plain letter. Two letters keep out about 99% of the register, where
// one letter let through every S and T name. Null for a name of only ignored words. It must never refuse a name the key pattern accepts.
export function getRegisterStartPattern(name: string): string | null {
  const key = getRegisterKey(name);
  if (key.length === 0) return null;
  const singapore = word("SINGAPORE") + "|" + word("S") + "\\s*['’]\\s*" + word("PORE");
  const own = key.length === 1 ? word(key) : word(key.charAt(0)) + MARKS + "(?:" + word(key.charAt(1)) + "|" + singapore + "|&)";
  return "^" + MARKS + "(?:(?:(?:" + word("THE") + "|" + singapore + ")" + MARKS + ")*" + own + "|&)";
}
