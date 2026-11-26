// Emails are stored and matched in lower case.
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
