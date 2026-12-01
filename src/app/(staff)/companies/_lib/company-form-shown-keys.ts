// The field keys the company form shows beside their input (the identity, address, compliance and capital fields, and
// the optional party rows). Any other key in a failure is listed in the form's summary so it is never lost.
const SHOWN = new Set([
  "uen", "name", "entityType", "status", "incorporationDate", "financialYearEndDay", "financialYearEndMonth", "fyeClearReason", "ownerUserId",
  "primarySsicCode", "primarySsicDescription", "paidUpCapital.totalValueCents", "paidUpCapital.numberOfShares",
  "registeredAddress.postalCode", "registeredAddress.streetName",
]);
const PARTY_PREFIXES = ["officers", "shareholders", "charges"];

export function companyFormShownKeys(fieldErrors: Record<string, string[]> | undefined, partiesOpen: boolean): string[] {
  return Object.keys(fieldErrors ?? {}).filter((key) => SHOWN.has(key) || (partiesOpen && PARTY_PREFIXES.some((prefix) => key.startsWith(prefix))));
}
