import type { OwnDocumentAnswers } from "../setup/own-answers-schema";

// The answers for one document each, by template, with the agreement each is made for: kept with the batch, so that an agreement started meanwhile never takes the place of the
// only one there was unseen.
export function chosenAgreements(own: Readonly<Record<string, OwnDocumentAnswers>>, agreements: Readonly<Record<string, { chosen: string | null }>>): Record<string, OwnDocumentAnswers> {
  const next = { ...own };
  for (const [templateId, { chosen }] of Object.entries(agreements)) if (chosen !== null) next[templateId] = { ...next[templateId], agreementId: chosen };
  return next;
}
