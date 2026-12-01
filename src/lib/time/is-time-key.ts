// True for a placeholder key that asks for a time of day: "custom.agm_time", "meeting.time", "startTime".
export function isTimeKey(key: string): boolean {
  return /(^|[._])time$|[a-z]Time$/.test(key);
}
