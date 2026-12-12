// How long until an envelope's links stop, in short plain words: "No limit", "Expired", "3 days 4 hours", "1 day", "5 hours",
// "Less than an hour".
export function timeRemainingText(expiresAt: Date | null, now: Date): string {
  if (expiresAt === null) return "No limit";
  const ms = expiresAt.getTime() - now.getTime();
  if (ms <= 0) return "Expired";
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;
  if (ms >= day) {
    const days = Math.floor(ms / day);
    const hours = Math.floor((ms % day) / hour);
    const dayText = days === 1 ? "1 day" : days + " days";
    if (hours === 0) return dayText;
    return dayText + " " + (hours === 1 ? "1 hour" : hours + " hours");
  }
  if (ms >= hour) {
    const hours = Math.floor(ms / hour);
    return hours === 1 ? "1 hour" : hours + " hours";
  }
  return "Less than an hour";
}
