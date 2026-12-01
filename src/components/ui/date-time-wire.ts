import { parseDateInput } from "@/lib/time/parse-date-input";
import { parseTimeInput } from "@/lib/time/parse-time-input";

// What a date-and-time field posts. Empty boxes post "". A readable date with a blank time is that day at 00:00; with a
// readable time it is "YYYY-MM-DDTHH:mm". Anything unreadable is posted as typed so the server refuses it.
export function dateTimeWire(day: string, rawDate: string, time: string): string {
  const text = time.trim();
  const date = day || parseDateInput(rawDate) || "";
  if (date === "" && rawDate.trim() === "" && text === "") return "";
  if (date === "") return (rawDate.trim() + " " + text).trim();
  if (text === "") return date + "T00:00";
  const clock = parseTimeInput(text);
  return date + "T" + (clock ?? text);
}
