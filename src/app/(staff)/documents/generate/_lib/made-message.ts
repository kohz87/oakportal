import { fieldLabel } from "@/lib/labels/field-label";
import { leftBlankText } from "./left-blank-text";
import { missingKeyLabel } from "./missing-key-label";

// What the line of a document that was made says: the fields that have to be filled, the details left blank, which stop nothing, and what else there is to know (message, a sentence). Empty when there is nothing.
export function madeMessage({ missing, blank, message }: { missing: readonly string[]; blank: readonly string[]; message: string }): string {
  const parts = [
    missing.length > 0 ? "Missing: " + missing.map((key) => missingKeyLabel(key, fieldLabel)).join(", ") : "",
    blank.length > 0 ? "Left blank: " + leftBlankText(blank) : "",
    message,
  ];
  return parts.filter(Boolean).join(". ");
}
