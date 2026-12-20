import { ValidationError } from "@/lib/errors";

// The choice editor's rows as posted (JSON). Bad JSON is a plain error, never a crash; the server checks each row's shape.
export function readOptionRows(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new ValidationError("The choices could not be read. Reload the page and try again.", { choices: ["The choices could not be read."] });
  }
}
