// Reads the choices of a question from its stored options column, for every shape the import and the builder write: a bare
// list, or Oakportal's own object holding a choices list. Anything else reads as no choices. Entries that cannot be read
// are dropped and the others keep their order.
import type { FieldChoice } from "@/lib/forms/options/field-choice";
import { readOneOption } from "@/lib/forms/options/read-one-option";
import { readStoredList } from "@/lib/forms/options/read-stored-list";

export function readFieldOptions(raw: unknown): FieldChoice[] {
  const choices: FieldChoice[] = [];
  for (const entry of readStoredList(raw)) {
    const choice = readOneOption(entry, 0);
    if (choice) choices.push(choice);
  }
  return choices;
}
