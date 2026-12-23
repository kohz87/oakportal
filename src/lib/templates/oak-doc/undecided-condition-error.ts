import { ValidationError } from "@/lib/errors";

// A document that can't be made because a condition asks for something Oakportal has no data for (a shareholder's address, say): it is reported, never guessed. fields: what the conditions ask for, by name.
export class UndecidedConditionError extends ValidationError {
  readonly fields: readonly string[];

  constructor(fields: Iterable<string>, template = "This Word template") {
    const names = [...new Set(fields)].sort();
    super(template + " has conditions on fields Oakportal has no data for yet: " + names.join(", ") + ".");
    this.fields = names;
  }
}
