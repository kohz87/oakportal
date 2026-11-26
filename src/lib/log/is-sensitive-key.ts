// Keys whose values are never written to logs: password, secret, token, pass and any key ending in "key".
export function isSensitiveKey(name: string): boolean {
  return /password|secret|token/i.test(name) || /key$/i.test(name) || name.toLowerCase() === "pass";
}
