const FORMAT = new Intl.DateTimeFormat("en-SG", {
  timeZone: "Asia/Singapore",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

// A datetime as the screens show it, in Singapore time, for example "25 Nov 2026, 11:24".
export function formatLockDate(date: Date | null): string {
  return date ? FORMAT.format(date) : "not yet";
}
