import { Pill } from "@/components/ui";
import { formatDate } from "@/lib/time/format";
import type { DryRunResult } from "@/server/automations/dry-run-automation";

// The outcome of a test on one response: whether the conditions were met, each condition, and the plain list of what would happen.
export function DryRunResultView({ result }: { result: DryRunResult }) {
  return (
    <div className="stack">
      <div className="row-center">
        <Pill tone={result.conditionsMet ? "green" : "grey"}>{result.conditionsMet ? "Conditions met" : "Conditions not met"}</Pill>
        <span className="foot-note">
          {result.respondent} · submitted {formatDate(new Date(result.submittedAt))}
        </span>
      </div>
      {result.rules.length > 0 ? (
        <ul className="list">
          {result.rules.map((rule) => (
            <li key={rule.label}>
              {rule.label}: {rule.met ? "yes" : "no"}
            </li>
          ))}
        </ul>
      ) : null}
      <ul className="list">
        {result.wouldDo.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="foot-note">Nothing was written or sent by this test.</p>
    </div>
  );
}
