import type { SignDocument, SigningAnswers } from "./signing-model";

// The answers before the signer touches anything: the saved text, tick and name values. Pictures start empty, and a date is
// not an answer the signer gives.
export function initialAnswers(documents: SignDocument[]): SigningAnswers {
  const fields: Record<string, string> = {};
  for (const doc of documents) {
    for (const field of doc.fields) {
      if (field.type === "SIGNATURE" || field.type === "INITIALS" || field.type === "DATE_SIGNED") continue;
      fields[field.id] = field.value;
    }
  }
  return { fields, signature: "", initials: "" };
}
