import { getRegisterKey } from "./get-register-key";

const PLAIN = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

// The plain letters and digits a register name must not start with to be a possible match, or null for a name of only ignored words. A
// match starts with the key's first letter, or with THE, SINGAPORE or S'PORE, so any other plain first letter rules the row out without
// the start pattern, which costs up to five times more on some letters. Marks, "&" and accented letters are never blocked: the start
// pattern decides about those. It must never block a name the start pattern accepts.
export function getRegisterBlockedFirstChars(name: string): string | null {
  const first = getRegisterKey(name).charAt(0);
  if (!first) return null;
  const blocked = [...PLAIN].filter((char) => char !== first && char !== "S" && char !== "T").join("");
  return blocked + blocked.toLowerCase().replace(/[0-9]/g, "");
}
