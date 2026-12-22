import { asRecord } from "./as-record";

export interface AutoApplyMarks {
  // Fields the automation wrote on the record. No later apply writes them again.
  written: string[];
  // Fields a step has claimed and not yet written, and the step that claimed them. Null when there are none.
  claim: { stepRunId: string; fieldIds: string[] } | null;
}

// What an automation has marked on an intake item, kept in its changes (autoAppliedFieldIds and autoClaim).
export function readAutoApplyMarks(changes: unknown): AutoApplyMarks {
  const ids = (value: unknown): string[] => (Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : []);
  const record = asRecord(changes);
  const claim = asRecord(record?.autoClaim);
  const claimed = ids(claim?.fieldIds);
  return {
    written: ids(record?.autoAppliedFieldIds),
    claim: typeof claim?.stepRunId === "string" && claimed.length > 0 ? { stepRunId: claim.stepRunId, fieldIds: claimed } : null,
  };
}
