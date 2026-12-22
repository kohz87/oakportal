// The "What this will do" sentence for PREPARE_DOCUMENT, in plain words. It always says the result is a draft a person checks.
export function prepareDocumentSentence(templateNames: readonly string[]): string {
  const names = templateNames.length > 0 ? templateNames.join(", ") : "a template";
  return "Then prepare a draft of " + names + " for the company. It is saved as a draft for a person to check. Nothing is sent or finalised.";
}
