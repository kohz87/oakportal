// A filter date (yyyy-mm-dd, as it rides in the address) as day-first words in Singapore time: "2026-12-01" gives "1 Dec 2026". Anything that is
// not a real date is returned as it came.
export function filterDateText(value: string): string {
  const date = new Date(value + "T12:00:00+08:00");
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Singapore", day: "numeric", month: "short", year: "numeric" }).format(date);
}
