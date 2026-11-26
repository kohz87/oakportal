// The primary email address of a contact, or the first one when none is marked primary.
export function primaryEmail(details: readonly { detailType: string; value: string; isPrimary: boolean }[]): string {
  const emails = details.filter((detail) => detail.detailType === "EMAIL");
  const primary = emails.find((detail) => detail.isPrimary) ?? emails[0];
  return primary ? primary.value : "";
}
