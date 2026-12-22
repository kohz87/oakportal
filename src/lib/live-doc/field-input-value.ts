import { isoFromText } from "@/lib/templates/oak-doc/iso-from-text";
import type { FieldType } from "@/lib/templates/fields/field-spec";
import { parseTimeInput } from "@/lib/time/parse-time-input";

// A printed value as its box takes it: "1 Dec 2026" as "2026-12-01", "2:30 pm" as "14:30", "Yes" as "yes", "S$2,400.00" as "2,400.00"
// (the box shows its own S$). The other types are the same.
export function fieldInputValue(printed: string, type: FieldType): string {
  if (type === "date") return isoFromText(printed) ?? printed;
  if (type === "time") return parseTimeInput(printed) ?? printed;
  if (type === "boolean") return printed.toLowerCase();
  if (type === "currency" || type === "fee") return printed.replace(/^S\$/, "");
  return printed;
}
