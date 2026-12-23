// Whether a typed ID has the form of a signature's (SIG-XXXX-XXXX).
export function isSignatureId(value: string): boolean {
  return /^SIG-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(value);
}
