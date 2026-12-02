import { pad2 } from "./pad-2";
import { parseTimeInput } from "./parse-time-input";

// A time of day as it reads in a sentence: "2:30 pm", "9:00 am", "12:00 pm" (noon), "12:00 am" (midnight). Whatever was typed
// ("2.30 p.m.", "14:30", "1430 hrs") prints the same way. Text that is not a time is returned as it was typed.
export function formatTimeText(text: string): string {
  const clock = parseTimeInput(text);
  if (!clock) return text;
  const hour = Number(clock.slice(0, 2));
  return (hour % 12 || 12) + ":" + pad2(Number(clock.slice(3))) + (hour < 12 ? " am" : " pm");
}
