import { TIME_MESSAGE } from "@/lib/time/time-message";

const DATE_THEN_TIME = /^(\d{4}-\d{2}-\d{2})T/;

// What to say about text that is not a moment: a real date with a time that cannot be read is about the time; anything else about both.
export function sentAtMessage(input: unknown): string {
  const date = typeof input === "string" ? DATE_THEN_TIME.exec(input.trim())?.[1] : undefined;
  if (date && !Number.isNaN(new Date(date + "T00:00:00+08:00").getTime())) return TIME_MESSAGE;
  return "Enter a real date, like 15 Mar 2027, and a time like 14:30 or 2:30pm.";
}
