import type { FormFieldType } from "@/generated/prisma/enums";
import { ValidationError } from "@/lib/errors";
import { isIdNumberField } from "./is-id-number-field";

interface IdFieldShape {
  type: FormFieldType;
  key: string;
  label: string | null;
  options: unknown;
}

// ID numbers are encrypted only when the question counts as an ID question (mapped to the ID number, or short text named
// like one). Refuses a change that would make such a question stop counting, since new answers would then be stored in clear.
export function assertIdFieldStaysEncrypted(before: IdFieldShape, after: IdFieldShape): void {
  if (isIdNumberField(before) && !isIdNumberField(after)) {
    throw new ValidationError("This question holds ID numbers. Keep it short text with its ID wording or mapping, so the answers stay encrypted.");
  }
}
