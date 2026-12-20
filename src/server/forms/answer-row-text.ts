import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { formatDayKey } from "@/lib/time/format-day-key";
import { isRealDayKey } from "@/lib/time/is-real-day-key";
import type { ChoiceText } from "./answer-choices";
import { matchChoice } from "./match-choice";

const STORED_CODE = /^[a-z][a-z0-9]*(_[a-z0-9]+)+$/;

// One entry of a repeating group (a shareholder, an officer) as "Name: Mei Ling Tan, Role: Director". Keys read as words
// ("fullName" is "Full name"), days in the app format, ID numbers as their stored mask, and blank values are left out.
// A value that matches a choice of the question with the same key shows that choice's wording; a leftover stored code reads as words.
export function answerRowText(row: Record<string, unknown>, choicesByKey: Readonly<Record<string, readonly ChoiceText[]>> = {}): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(row)) {
    let text = "";
    if (typeof value === "string") {
      const trimmed = value.trim();
      const own = matchChoice(trimmed, choicesByKey[key] ?? []);
      // A drawn signature inside an entry is never printed as base64.
      text = /^data:image\//i.test(trimmed) ? "Drawn signature" : own !== null ? own : isRealDayKey(trimmed) ? formatDayKey(trimmed) : STORED_CODE.test(trimmed) ? humanizeEnum(trimmed) : trimmed;
    } else if (typeof value === "number") text = String(value);
    else if (typeof value === "boolean") text = value ? "Yes" : "No";
    else if (value && typeof value === "object" && typeof (value as { masked?: unknown }).masked === "string") text = (value as { masked: string }).masked;
    if (text === "") continue;
    parts.push(humanizeEnum(key.replace(/([a-z])([A-Z])/g, "$1_$2").replace(/[.\-\s]+/g, "_")) + ": " + text);
  }
  return parts.join(", ");
}
