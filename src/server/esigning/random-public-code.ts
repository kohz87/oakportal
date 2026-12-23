import { randomInt } from "node:crypto";

// Letters and digits without the look-alikes (0, O, 1, I, L).
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

// A code people read from paper and type in: the prefix and two groups of four, for example OAK-7F3K-29QD.
export function randomPublicCode(prefix: "OAK" | "SIG"): string {
  let code = "";
  for (let index = 0; index < 8; index += 1) {
    code += ALPHABET[randomInt(ALPHABET.length)];
    if (index === 3) code += "-";
  }
  return prefix + "-" + code;
}
