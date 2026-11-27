import { STAGE_CLAIM_PREFIX } from "./stage-claim-marker";

// Whether a stage's linkedRecordId is only a claim marker, not a real record.
export function isStageClaim(linkedRecordId: string | null): boolean {
  return linkedRecordId !== null && linkedRecordId.startsWith(STAGE_CLAIM_PREFIX);
}
