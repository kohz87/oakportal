import { randomInt } from "node:crypto";

// Letters and digits without the look-alikes (0, O, 1, I, L).
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

// Public id for the certificate check page, for example OAK-7F3K-29QD.
export function generateCertificateId(): string {
  let code = "";
  for (let index = 0; index < 8; index += 1) {
    code += ALPHABET[randomInt(ALPHABET.length)];
    if (index === 3) code += "-";
  }
  return "OAK-" + code;
}
