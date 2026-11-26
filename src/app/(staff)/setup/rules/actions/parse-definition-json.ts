import { ValidationError } from "@/lib/errors";

// The definition the draft editor sent as JSON. Text that is not JSON is a validation error, never a crash.
export function parseDefinitionJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new ValidationError("The draft could not be read. Reload the page and try again.");
  }
}
