export interface FinancialYearEnd {
  financialYearEndDay: number;
  financialYearEndMonth: number;
}

// Reads "month-day" from the form. Blank or invalid values give null (no year end recorded).
export function parseFyeOptionValue(value: string): FinancialYearEnd | null {
  const match = /^(\d{1,2})-(\d{1,2})$/.exec(value);
  if (!match) return null;
  const month = Number(match[1]);
  const day = Number(match[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { financialYearEndDay: day, financialYearEndMonth: month };
}
