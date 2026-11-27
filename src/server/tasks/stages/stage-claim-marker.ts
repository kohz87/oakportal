// What a stage's linkedRecordId holds while a person's click is starting its action (before the real id is known).
export const STAGE_CLAIM_PREFIX = "pending:";

export function stageClaimMarker(stageId: string): string {
  return STAGE_CLAIM_PREFIX + stageId;
}

// A claim older than this is taken to be left by a crashed request and may be claimed again.
export const STAGE_CLAIM_TTL_MS = 5 * 60 * 1000;
