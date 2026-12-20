// The time zones a time field can carry: Oakcloud's list of 15 values, copied as they are. Only an exact value from this
// list is read as a default; Singapore time is the fallback.
export const TIMEZONE_VALUES: readonly string[] = [
  "Asia/Singapore",
  "Asia/Kuala_Lumpur",
  "Asia/Hong_Kong",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Asia/Bangkok",
  "Asia/Jakarta",
  "Asia/Manila",
  "Asia/Dubai",
  "Europe/London",
  "Europe/Paris",
  "America/New_York",
  "America/Los_Angeles",
  "Australia/Sydney",
  "UTC",
];

export const DEFAULT_TIMEZONE = "Asia/Singapore";
