import { ValidationError } from "@/lib/errors";
import { choiceEditorLabel } from "./choice-editor-label";
import type { FieldChoice } from "@/lib/forms/options/field-choice";

// A record mapping proposes the stored value of an answer, not its wording. Refused while any choice stores something other
// than what the client reads (a code such as "SG" for "Singaporean"), so a code is never proposed for a record.
export function assertChoicesMappable(entries: readonly FieldChoice[], type?: string): void {
  // A dropdown never shows an Other box or nested choices (the builder cannot remove them), so only the other types are refused.
  if (type !== "DROPDOWN" && entries.some((entry) => entry.allowTextInput || entry.childOptions.length > 0)) {
    const message = "A question that fills in a client record takes the choice itself, so it cannot have an Other box or nested choices. Remove them, or clear the record mapping.";
    throw new ValidationError(message, { mapTo: [message] });
  }
  if (entries.every((entry) => entry.value === choiceEditorLabel(entry.label))) return;
  const message = "These imported choices save different text from what the client reads, so this question cannot be mapped yet. Use a list whose choices read the same as they are saved, or clear the record mapping.";
  throw new ValidationError(message, { mapTo: [message] });
}
