// How a signer reached the document, as the certificate states it.
export function accessModeLabel(requiresAccessCode: boolean): string {
  return requiresAccessCode ? "Secure link with a one-time email code" : "Secure link";
}
