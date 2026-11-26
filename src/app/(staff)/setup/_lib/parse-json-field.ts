import { ValidationError } from "@/lib/errors";

// Reads a JSON string posted by the editor. A value that is not JSON is a validation error.
export function parseJsonField(value: FormDataEntryValue | null): unknown {
  if (typeof value !== "string" || value.trim() === "") return undefined;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    throw new ValidationError("The document could not be read. Reload the page and try again.", {
      contentJson: ["The document could not be read."],
    });
  }
}
