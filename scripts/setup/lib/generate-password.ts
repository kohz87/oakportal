import { randomInt } from "node:crypto";
import { failedPasswordRules } from "../../../src/server/auth/password-rules";

const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghjkmnpqrstuvwxyz";
const DIGITS = "23456789";
const PASSWORD_LENGTH = 24;

// A random password from unambiguous letters and digits. Every character class is present, and the result must pass the app's rules.
export function generateStrongPassword(): string {
  const pick = (set: string): string => set.charAt(randomInt(set.length));
  const everything = UPPER + LOWER + DIGITS;
  for (;;) {
    const chars = [pick(UPPER), pick(LOWER), pick(DIGITS)];
    while (chars.length < PASSWORD_LENGTH) chars.push(pick(everything));
    // Fisher-Yates shuffle, so the required classes do not sit at the start.
    for (let i = chars.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    const password = chars.join("");
    if (failedPasswordRules(password).length === 0) return password;
  }
}
