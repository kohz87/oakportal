import { countNoun } from "@/lib/labels/count-noun";
// The summary line for a set of field errors. Two or more wrong fields: "3 fields need attention". Exactly one wrong
// field: that field's own message (so a form that shows only the summary still tells the real reason). Nothing wrong:
// the generic line. It is never the field messages joined, so a form that lists the messages itself says nothing twice.
export function summariseFieldErrors(fieldErrors: Record<string, string[]>): string {
  const wrong = Object.values(fieldErrors).filter((messages) => messages.length > 0);
  if (wrong.length >= 2) return countNoun(wrong.length, "field") + " need attention";
  return wrong[0]?.[0] ?? "Some fields are invalid";
}
