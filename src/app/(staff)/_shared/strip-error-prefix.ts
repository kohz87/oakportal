import type { ActionFailure } from "./action-result";
import { mergeFieldErrors } from "./merge-field-errors";

// A service that wraps its input (stage.name, patch.name) names its field errors by the wrapper's path. A form names its
// inputs plainly, so this removes the wrapper from each key (and joins fields that end up with the same name).
export function stripErrorPrefix(failure: ActionFailure, prefixes: readonly string[]): ActionFailure {
  const fieldErrors: Record<string, string[]> = {};
  for (const [key, messages] of Object.entries(failure.fieldErrors)) {
    const prefix = prefixes.find((candidate) => key.startsWith(candidate));
    mergeFieldErrors(fieldErrors, { [prefix ? key.slice(prefix.length) : key]: messages });
  }
  return { ...failure, fieldErrors };
}
