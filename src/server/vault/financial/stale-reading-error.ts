import { ConflictError } from "@/lib/errors";

// The refusal when a reading changed after the person (or the agent's proposal) looked at it.
export function staleReadingError(): ConflictError {
  return new ConflictError("This reading was changed by someone else, or by a new read, after you opened it. Reload the page and check it again.");
}
