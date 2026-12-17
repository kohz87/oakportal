import { pictureKind } from "./picture-kind";
import type { SignDocument, SigningAnswers } from "./signing-model";

// The answers before the signer touches anything: the saved text, tick and name values. Signature and initials boxes start
// unapplied and the pictures empty; a date is not an answer the signer gives.
export function initialAnswers(documents: SignDocument[]): SigningAnswers {
  const fields: Record<string, string> = {};
  for (const doc of documents) {
    for (const field of doc.fields) {
      if (field.type === "DATE_SIGNED") continue;
      fields[field.id] = pictureKind(field.type) ? "" : field.value;
    }
  }
  return { fields, signature: "", initials: "" };
}
