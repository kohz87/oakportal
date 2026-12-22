import { isNameCheckRecord } from "./is-name-check-record";
import { readNameCheckRecords } from "./read-name-check-records";
import { readNameCheckText } from "./read-name-check-text";
import { NAME_CHECK_NAME_MAX_LENGTH, type NameCheckAssessment, type NameCheckResultValue } from "./name-check-types";

const ASSESSMENTS: readonly string[] = ["AVAILABLE", "SIMILAR_WARNING", "IDENTICAL", "REVIEW_REQUIRED", "UNAVAILABLE"];
const REASON_CODE_PATTERN = /^[A-Z0-9_]{1,64}$/;

// Reads one stored or sent result, or returns null when it is not one. An old result with no assessment is read from its
// "available" flag (true is AVAILABLE, false is SIMILAR_WARNING), as Oakcloud did. Only known fields are kept.
export function parseNameCheckResult(value: unknown): NameCheckResultValue | null {
  if (!isNameCheckRecord(value)) return null;
  const name = readNameCheckText(value.name, NAME_CHECK_NAME_MAX_LENGTH);
  const checkedAt = readNameCheckText(value.checkedAt, 64);
  if (!name || !checkedAt) return null;
  const rawAssessment = typeof value.assessment === "string" ? value.assessment : "";
  let assessment: NameCheckAssessment | null = null;
  if (ASSESSMENTS.includes(rawAssessment)) assessment = rawAssessment as NameCheckAssessment;
  else if (typeof value.available === "boolean") assessment = value.available ? "AVAILABLE" : "SIMILAR_WARNING";
  if (!assessment) return null;
  const reasonCodes = Array.isArray(value.reasonCodes)
    ? value.reasonCodes.filter((code): code is string => typeof code === "string" && REASON_CODE_PATTERN.test(code)).slice(0, 10)
    : [];
  const dataAsOf = readNameCheckText(value.dataAsOf, 64) || null;
  const source = value.source === "server" || value.source === "client" ? value.source : undefined;
  return {
    name,
    available: assessment === "AVAILABLE",
    assessment,
    checkedAt,
    dataAsOf,
    records: readNameCheckRecords(value.records),
    reasonCodes,
    ...(source ? { source } : {}),
  };
}
