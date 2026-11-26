// Keys whose values never appear in the audit drawer: passwords, tokens, secrets, encrypted copies and hashes.
// Identity numbers (NRIC, FIN, passport) count as secrets even when masked: they are personal data.
const SECRET_KEY = /password|passcode|secret|token|encrypted|hash|^pass$|key$|id_?number|nric|passport|^fin$/i;

export function isSecretKey(key: string): boolean {
  return SECRET_KEY.test(key);
}
