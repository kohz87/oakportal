import type { NameCheckAssessment, NameCheckRecordValue } from "@/lib/forms/name-check/name-check-types";
import { collectNameMatches } from "./collect-name-matches";
import { requiresCompanyNameReview } from "./requires-company-name-review";
import type { RegisterCandidate } from "./find-register-candidates";

export interface NameAssessment {
  assessment: NameCheckAssessment;
  records: NameCheckRecordValue[];
  reasonCodes: string[];
}

// The outcome for a name against the register rows that were read. Pure: no database, no clock. A name with a word that needs a
// review is never compared with the register. Identical beats similar, and a name with neither is AVAILABLE.
export function assessCompanyName(name: string, rows: readonly RegisterCandidate[]): NameAssessment {
  if (requiresCompanyNameReview(name)) {
    return { assessment: "REVIEW_REQUIRED", records: [], reasonCodes: ["RESTRICTED_OR_PROHIBITED_TERM"] };
  }
  const records = collectNameMatches(name, rows);
  if (records.some((record) => record.matchType === "IDENTICAL")) {
    return { assessment: "IDENTICAL", records, reasonCodes: ["IDENTICAL_AFTER_ACRA_NORMALIZATION"] };
  }
  if (records.length > 0) return { assessment: "SIMILAR_WARNING", records, reasonCodes: ["CURATED_LEXICAL_FAMILY_MATCH"] };
  return { assessment: "AVAILABLE", records: [], reasonCodes: [] };
}
