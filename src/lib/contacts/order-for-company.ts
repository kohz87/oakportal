// The order in which a contact's emails or phones are used: those tied to the company at hand, then the general ones, then those tied to
// another company (only for a contact with nothing else, so no one loses the email they had). Within each, the given order stays, so give the
// rows primary first. With no company, general ones come first.
export function orderForCompany<T extends { companyId?: string | null }>(rows: readonly T[], companyId: string | null): T[] {
  const rank = (row: T) => (!row.companyId ? 1 : row.companyId === companyId ? 0 : 2);
  return [...rows].sort((a, b) => rank(a) - rank(b));
}
