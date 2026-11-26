// Public pages show a signer's email only in masked form: first letter, then asterisks, then the domain.
export function maskEmail(email: string | null): string {
  if (!email) return "";
  const at = email.indexOf("@");
  if (at <= 0) return "****";
  return email.charAt(0) + "****" + email.slice(at);
}
