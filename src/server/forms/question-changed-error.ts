import { ConflictError } from "@/lib/errors";

// What a person reads when the question they are saving was saved by somebody else in the meantime.
export function questionChangedError(): ConflictError {
  return new ConflictError("This question was changed by someone else. Reload the page and edit again.");
}
