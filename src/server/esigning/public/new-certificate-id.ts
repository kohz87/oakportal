import { randomBytes } from "node:crypto";
import { CERTIFICATE_ID_ALPHABET } from "./certificate-id";

export function newCertificateId(): string {
  const bytes = randomBytes(8);
  let out = "";
  for (let i = 0; i < 8; i += 1) {
    out += CERTIFICATE_ID_ALPHABET[bytes[i] % CERTIFICATE_ID_ALPHABET.length];
    if (i === 3) out += "-";
  }
  return "OAK-" + out;
}
