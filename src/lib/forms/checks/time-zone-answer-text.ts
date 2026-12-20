// A stored time answer as plain text for the staff page and the PDF: "2:30 pm, Tokyo". A blank time gives an empty string.
import { formatTimeText } from "@/lib/time/format-time-text";
import { timeZoneLabel } from "./time-zone-label";
import { readTimeZoneAnswer } from "./read-time-zone-answer";

export function timeZoneAnswerText(value: unknown): string {
  const { time, zone } = readTimeZoneAnswer(value);
  if (time === "") return "";
  return formatTimeText(time) + ", " + timeZoneLabel(zone);
}
