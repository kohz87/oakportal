const DATE_THEN_TIME = /^(\d{4}-\d{2}-\d{2})T/;

// What to say about text that is not a moment: a real date with a time that cannot be read is about the time; anything else about both.
export function sentAtMessage(input: unknown): string {
  const date = typeof input === "string" ? DATE_THEN_TIME.exec(input.trim())?.[1] : undefined;
  if (date && !Number.isNaN(new Date(date + "T00:00:00+08:00").getTime())) return "Enter a time like 14:30.";
  return "Enter a date like 1 Dec 2026 and a time like 14:30.";
}
