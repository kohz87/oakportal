import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { formatDayKey } from "@/lib/time/format-day-key";
import { isRealDayKey } from "@/lib/time/is-real-day-key";

// One entry of a repeating group (a shareholder, an officer) as "Name: Mei Ling Tan, Role: Director". Keys read as words
// ("fullName" is "Full name"), days in the app format, ID numbers as their stored mask, and blank values are left out.
export function answerRowText(row: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(row)) {
    let text = "";
    if (typeof value === "string") text = isRealDayKey(value) ? formatDayKey(value) : value.trim();
    else if (typeof value === "number") text = String(value);
    else if (typeof value === "boolean") text = value ? "Yes" : "No";
    else if (value && typeof value === "object" && typeof (value as { masked?: unknown }).masked === "string") text = (value as { masked: string }).masked;
    if (text === "") continue;
    parts.push(humanizeEnum(key.replace(/([a-z])([A-Z])/g, "$1_$2").replace(/[.\-\s]+/g, "_")) + ": " + text);
  }
  return parts.join(", ");
}
