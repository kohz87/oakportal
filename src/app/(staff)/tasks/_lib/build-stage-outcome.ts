export type StageOutcomeInput = {
  type: string;
  companyId?: string;
  generatedDocumentId?: string;
  esigningEnvelopeId?: string;
};

// Turns the outcome type and the linked record id from the form into the outcome the service takes.
export function buildStageOutcome(type: string, recordId: string | undefined): StageOutcomeInput {
  if (type === "COMPANY") return { type, companyId: recordId };
  if (type === "GENERATED_DOCUMENT") return { type, generatedDocumentId: recordId };
  if (type === "ESIGNING_ENVELOPE") return { type, esigningEnvelopeId: recordId };
  return { type };
}
