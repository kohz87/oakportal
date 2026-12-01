import { pad2 } from "./pad-2";

const CLOCK = /^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?$/;
const FOUR_DIGITS = /^(\d{2})(\d{2})$/;

// Reads a time of day a person typed and returns "HH:mm" (24-hour), or null when it is not a real time.
// "14:05", "9:30", "0930", "1400 hrs", "2.05pm", "10.00 a.m." and "9am" all work. Blank text gives null.
export function parseTimeInput(text: string): string | null {
  // "a.m." / "p.m." become "am" / "pm", and a closing "hrs", "hr", "hours" or "h" (as in "1400 hrs") is dropped.
  const t = text
    .trim()
    .toLowerCase()
    .replace(/([ap])\.\s?m\.?/g, "$1m")
    .replace(/\s*(?:hours?|hrs?|h)\.?$/, "");
  const four = FOUR_DIGITS.exec(t);
  const clock = CLOCK.exec(t);
  const parts = four ? [four[1], four[2], undefined] : clock ? [clock[1], clock[2], clock[3]] : null;
  if (!parts) return null;
  let hour = Number(parts[0]);
  const minute = Number(parts[1] ?? "0");
  const meridiem = parts[2];
  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (meridiem === "pm" ? 12 : 0);
  }
  if (hour > 23 || minute > 59) return null;
  return pad2(hour) + ":" + pad2(minute);
}
