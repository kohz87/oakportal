import { isFieldNeeded } from "./is-field-needed";
import { pictureKind } from "./picture-kind";
import type { SignField } from "./signing-model";

// What the counts call the signer's work: "signed" when every field the signer must act on is a signature or initials box, else "done".
export function progressNoun(fields: SignField[]): "signed" | "done" {
  const needed = fields.filter(isFieldNeeded);
  return needed.length > 0 && needed.every((field) => pictureKind(field.type) !== null) ? "signed" : "done";
}
