// The first financial year end as "2026-12-31": the first year-end day on or after incorporation (a 29th to 31st in a shorter month
// falls on that month's last day). Null without an incorporation date or a valid year end.
export function firstFinancialYearEnd(incorporation: string | null, day: number | null, month: number | null): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(incorporation ?? "");
  if (!match || !day || !month || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const [year, incorporatedMonth, incorporatedDay] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const year_ = month > incorporatedMonth || (month === incorporatedMonth && day >= incorporatedDay) ? year : year + 1;
  const last = new Date(Date.UTC(year_, month, 0)).getUTCDate();
  return String(year_).padStart(4, "0") + "-" + String(month).padStart(2, "0") + "-" + String(Math.min(day, last)).padStart(2, "0");
}
