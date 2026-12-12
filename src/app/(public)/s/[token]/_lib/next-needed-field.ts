import { isFieldDone } from "./is-field-done";
import { isFieldNeeded } from "./is-field-needed";
import type { SignField, SigningAnswers } from "./signing-model";

// The next field the signer must still fill, in the order given (document order, then page, then position). The search starts
// after the current field, wraps round to the start, and checks the current field last. Null when nothing is left.
export function nextNeededField(fields: SignField[], answers: SigningAnswers, currentId: string | null): SignField | null {
  const count = fields.length;
  if (count === 0) return null;
  const start = currentId === null ? -1 : fields.findIndex((field) => field.id === currentId);
  for (let step = 1; step <= count; step++) {
    const field = fields[(start + step) % count];
    if (field && isFieldNeeded(field) && !isFieldDone(field, answers)) return field;
  }
  return null;
}
