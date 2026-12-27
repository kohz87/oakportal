import { leftBlankText } from "./left-blank-text";
import type { MissingField } from "./missing-field";

// What the line of a document that was made says: the fields that have to be filled, what else is not complete, the details left blank, which stop nothing, and what else there is to know (message, a sentence). Empty when there is nothing.
export function madeMessage({ missing, blank, names, needs, message }: { missing: readonly MissingField[]; blank: readonly string[]; names?: Readonly<Record<string, string>>; needs: readonly string[]; message: string }): string {
  const parts = [
    missing.length > 0 ? "Missing: " + missing.map(({ label }) => label).join(", ") : "",
    ...needs.map((need) => need.replace(/\.$/, "")),
    blank.length > 0 ? "Left blank: " + leftBlankText(blank, names) : "",
    message,
  ];
  return parts.filter(Boolean).join(". ");
}
