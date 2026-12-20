// Whether an ACRA date (YYYY-MM-DD) is later than a company's stored date, or the company has none. Only a later real date moves a company's date.
export function isLaterAcraDate(acraIsoDate: string, current: Date | null): boolean {
  const acra = new Date(`${acraIsoDate}T00:00:00.000Z`).getTime();
  if (Number.isNaN(acra)) return false;
  return !current || current.getTime() < acra;
}
