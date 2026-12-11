// Whether a question can be required of a client. A read-only question is never posted by the browser, and a hidden one is
// never shown, so requiring either would block the client from finishing with no way to fix it.
export function isAnswerRequired(field: { isRequired: boolean; isReadOnly: boolean; type: string }): boolean {
  return field.isRequired && !field.isReadOnly && field.type !== "HIDDEN";
}
