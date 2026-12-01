import { ValidationError } from "@/lib/errors";
import { STAGE_OUTCOME_TYPE, type StageActionType, type StageOutcomeKind } from "@/server/pipelines/stage-action-config";

export type StageOutcomeInput = {
  type: StageOutcomeKind;
  companyId?: string | null;
  generatedDocumentId?: string | null;
  esigningEnvelopeId?: string | null;
};

export type NormalizedOutcome = {
  type: StageOutcomeKind;
  companyId: string | null;
  generatedDocumentId: string | null;
  esigningEnvelopeId: string | null;
};

// Manual stages take no outcome. Other stages need one of their own type, linked to a record.
export function normalizeStageOutcome(actionType: StageActionType, outcome: StageOutcomeInput | undefined): NormalizedOutcome | null {
  const expected = STAGE_OUTCOME_TYPE[actionType];
  if (expected === null) {
    if (outcome) throw new ValidationError("Manual stages do not take an outcome.");
    return null;
  }
  if (!outcome) throw new ValidationError("This stage needs an outcome of type " + expected + ".");
  if (outcome.type !== expected) {
    throw new ValidationError("This stage produces " + expected + ", not " + outcome.type + ".");
  }
  const normalized: NormalizedOutcome = {
    type: outcome.type,
    companyId: outcome.companyId ?? null,
    generatedDocumentId: outcome.generatedDocumentId ?? null,
    esigningEnvelopeId: outcome.esigningEnvelopeId ?? null,
  };
  const linked = expected === "COMPANY"
    ? normalized.companyId
    : expected === "GENERATED_DOCUMENT"
      ? normalized.generatedDocumentId
      : normalized.esigningEnvelopeId;
  if (!linked) throw new ValidationError("Choose the record this outcome links to.", { recordId: ["Choose the record this outcome links to."] });
  return normalized;
}
