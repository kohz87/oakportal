// Values never printed in a report: ID numbers and their parts, hashes, ciphertext, tokens, passwords and secrets.
export function isSecretField(field: string): boolean {
  return /idnumber|identificationnumber|hash|encrypted|token|password|secret/i.test(field);
}
