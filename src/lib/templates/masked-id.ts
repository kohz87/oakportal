// The ID number as shown in documents: the stored prefix, masked dots and the last four characters.
// The full number is never decrypted here.
export function maskedId(prefix: string | null, last4: string | null): string | null {
  if (last4 === null || last4 === "") return null;
  return (prefix ?? "") + "••••" + last4;
}
