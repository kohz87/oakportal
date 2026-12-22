import type { FieldChoice } from "@/lib/templates/fields/field-spec";

// The options typed one per line. A line still as it was shown keeps the value behind it, which may read otherwise.
export function readOptionLines(text: string, shown: readonly FieldChoice[]): (string | FieldChoice)[] {
  const lines = text.split("\n").map((line) => line.trim()).filter((line) => line.length > 0);
  return lines.map((line) => shown.find((choice) => choice.label === line && choice.value !== line) ?? line);
}
