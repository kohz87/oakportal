// True for a placeholder key that asks for a day: "custom.agm_date", "company.lastAgmDate", "date".
export function isDateKey(key: string): boolean {
  return /(^|[._])date$|[a-z]Date$/.test(key);
}
