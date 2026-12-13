// A display name from an email address: "meiling.tan@example.com" reads "meiling.tan".
export function nameFromEmail(email: string): string {
  return email.split("@")[0] ?? email;
}
