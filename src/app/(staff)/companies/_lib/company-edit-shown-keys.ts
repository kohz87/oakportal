// The field keys the edit form shows beside their input. Any other key in a failure is listed in the form's summary instead,
// so it is never lost.
const SHOWN = new Set([
  "name", "entityType", "status", "incorporationDate", "financialYearEndDay", "financialYearEndMonth", "fyeClearReason",
  "primarySsicCode", "primarySsicDescription", "secondarySsicCode", "secondarySsicDescription", "firstFinancialYear",
  "registeredAddress.postalCode", "registeredAddress.streetName",
]);

export function companyEditShownKeys(fieldErrors: Record<string, string[]> | undefined): string[] {
  return Object.keys(fieldErrors ?? {}).filter((key) => SHOWN.has(key));
}
