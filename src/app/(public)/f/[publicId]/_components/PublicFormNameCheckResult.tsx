import { describeNameCheckAssessment } from "@/lib/forms/name-check/describe-name-check-assessment";
import { describeNameCheckReason } from "@/lib/forms/name-check/describe-name-check-reason";
import { formatNameCheckDataAsOf } from "@/lib/forms/name-check/format-name-check-data-as-of";
import type { NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";

export interface PublicFormNameCheckResultProps {
  result: NameCheckResultValue | null;
}

// What the check found, in plain words, with the matching companies and the date of the register copy. Nothing is shown before a
// check. The wrapper is always there (the live region), so a screen reader hears the outcome when it arrives.
export function PublicFormNameCheckResult({ result }: PublicFormNameCheckResultProps) {
  const outcome = result ? describeNameCheckAssessment(result.assessment, result.reasonCodes) : null;
  const reasons = result ? result.reasonCodes.map((code) => describeNameCheckReason(code)).filter((reason): reason is string => reason !== null) : [];
  const dataAsOf = result ? formatNameCheckDataAsOf(result.dataAsOf) : null;
  return (
    <div className="pub-name-check-result" role="status" aria-live="polite">
      {result && outcome && (
        <div className={outcome.tone === "success" ? "pub-name-check-box pub-name-check-box--success" : "pub-name-check-box pub-name-check-box--warning"}>
          <p className="pub-name-check-title">{outcome.title}</p>
          {reasons.length > 0 && (
            <ul className="pub-name-check-reasons">
              {reasons.map((reason) => <li key={reason}>{reason}</li>)}
            </ul>
          )}
          {result.records.length > 0 && (
            <ul className="pub-name-check-records">
              {result.records.map((record, index) => (
                <li key={(record.uen || "record") + "-" + index}>
                  {record.entityName || "-"}
                  {record.uen ? " (" + record.uen + ")" : ""}
                  {record.entityStatus ? " — " + record.entityStatus : ""}
                  {record.matchType === "IDENTICAL" ? " — identical" : record.matchType === "SIMILAR_WARNING" ? " — similar" : ""}
                </li>
              ))}
            </ul>
          )}
          {dataAsOf && <p className="pub-name-check-date">{dataAsOf}</p>}
        </div>
      )}
    </div>
  );
}
