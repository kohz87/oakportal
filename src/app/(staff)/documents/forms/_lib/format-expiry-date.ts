// A link's expiry as the mockup writes it: "Wed 23 Dec" (Singapore time); the year is added only when it is not this year.
export function formatExpiryDate(d: Date, now: Date = new Date()): string {
  const parts = (date: Date) =>
    Object.fromEntries(
      new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Singapore", weekday: "short", day: "numeric", month: "short", year: "numeric" })
        .formatToParts(date)
        .map((part) => [part.type, part.value]),
    );
  const p = parts(d);
  const text = p.weekday + " " + p.day + " " + p.month;
  return p.year === parts(now).year ? text : text + " " + p.year;
}
