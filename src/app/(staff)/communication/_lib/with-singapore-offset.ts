const LOCAL_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

// Adds the Singapore offset to a datetime-local value, so the server reads it in Asia/Singapore whatever the host time zone.
// Empty input gives undefined. Anything else unrecognised is returned unchanged for the schema to reject.
export function withSingaporeOffset(value: string): string | undefined {
  if (value === "") return undefined;
  return LOCAL_DATETIME.test(value) ? value + "+08:00" : value;
}
