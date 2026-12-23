const FIRST_YEAR_FROM = ["company.incorporationDate", "company.financialYearEnd"];

// What to say under a record value that stays as it is while another one it goes with was changed, or null. The registered address stands in
// several fields, an auditor has an address of its own, and the first year end is worked out from two other dates.
export function staleRecordNote(key: string, changed: readonly string[]): string | null {
  const isAddress = (one: string) => one === "company.registeredAddress" || one.startsWith("company.address.");
  if (isAddress(key) && changed.some(isAddress)) return "Still the record's: change it too if it moved";
  if (key === "company.auditorAddress" && changed.includes("company.auditorName")) return "Still the record's: change it too if the auditor is another one";
  if (key === "company.firstFinancialYearEnd" && changed.some((one) => FIRST_YEAR_FROM.includes(one))) return "Still worked out from the record: change it too if it is another date now";
  return null;
}
