// Checks a joined time answer ("14:30 Asia/Singapore"): the time must be HH:MM from 00:00 to 23:59, and the zone must be one
// the runtime knows. A zone left out means the default. Blank text is not checked here.
export function checkTimeZone(text: string): string | null {
  const value = text.trim();
  if (value === "") return null;
  const at = value.lastIndexOf(" ");
  const clock = at === -1 ? value : value.slice(0, at).trim();
  const zone = at === -1 ? "" : value.slice(at + 1).trim();
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(clock)) return "Enter a time, for example 2:30 pm.";
  if (zone === "") return null;
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return null;
  } catch {
    return "Choose a time zone from the list.";
  }
}
