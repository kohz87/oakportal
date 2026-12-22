// Browser-safe shapes of a company name check. The same shape is sent by the check route, kept in the submission's metadata under
// nameCheckResults (Oakcloud's key, so imported responses read the same) and shown by the public form and the staff response view.
// Nothing here reads the database; it holds only what a visitor may see: public register facts, never a client's record.

export type NameCheckAssessment = "AVAILABLE" | "SIMILAR_WARNING" | "IDENTICAL" | "REVIEW_REQUIRED" | "UNAVAILABLE";

export type NameCheckMatchType = "SIMILAR_WARNING" | "IDENTICAL";

export interface NameCheckRecordValue {
  uen: string;
  entityName: string;
  entityStatus: string;
  matchType?: NameCheckMatchType;
}

export interface NameCheckResultValue {
  /** The name that was checked, trimmed. */
  name: string;
  /** True only when the assessment is AVAILABLE. */
  available: boolean;
  assessment: NameCheckAssessment;
  checkedAt: string;
  /** Last update of the register copy the check ran against, or null when unknown. */
  dataAsOf: string | null;
  records: NameCheckRecordValue[];
  reasonCodes: string[];
  /** "server" when the result came from the check made on submit. */
  source?: "client" | "server";
}

export const NAME_CHECK_RECORD_LIMIT = 10;
export const NAME_CHECK_NAME_MIN_LENGTH = 2;
export const NAME_CHECK_NAME_MAX_LENGTH = 300;
