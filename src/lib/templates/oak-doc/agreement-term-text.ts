const MONTHS_PER_YEAR = 12;

// "1 year", "2 years", "18 months", as Oakcloud words an agreement's term. Blank when the months are not a whole number above zero.
export function agreementTermText(months: string): string {
  const count = Number(months);
  if (!Number.isInteger(count) || count <= 0) return "";
  if (count % MONTHS_PER_YEAR === 0) return count / MONTHS_PER_YEAR + (count === MONTHS_PER_YEAR ? " year" : " years");
  return count + (count === 1 ? " month" : " months");
}
