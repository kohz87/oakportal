import { ownValue } from "@/lib/own-value";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { withUsualValues } from "@/lib/templates/own-fields/with-usual-values";
import { answerMark } from "../../_live/_lib/answer-mark";
import type { DocumentAt } from "../_lib/document-at";
import { documentAnswers } from "../_lib/document-answers";
import { ownAnswers } from "../_lib/own-answers";
import { setOwnAnswer } from "../_lib/set-own-answer";
import type { WizardState } from "../_lib/wizard-types";
import { FieldInput } from "./FieldInput";

export interface SetupMoreQuestionsProps {
  specs: readonly FieldSpec[];
  at: DocumentAt;
  state: WizardState;
  change: (next: (now: WizardState) => WizardState) => WizardState;
  problems: Readonly<Record<string, string>>;
  /** A question that is asked before them. */
  first?: ReactNode;
}

// None of them is a blank on the page.
const NONE: ReadonlySet<string> = new Set();

// The questions with no place of their own in the text, because the answer decides what is printed. The page follows as
// soon as it is read again.
export function SetupMoreQuestions({ specs, at, state, change, problems, first = null }: SetupMoreQuestionsProps) {
  if (specs.length === 0 && !first) return null;
  const { masterValues } = documentAnswers(state, at);
  return (
    <Card title="What it says" subtitle="These answers decide what the text holds.">
      <div className="live-questions">
        {first}
        {specs.map((spec) => {
          // The usual answer until somebody says something else for this document, nothing too.
          const value = ownValue(withUsualValues(masterValues, [spec], ownAnswers(state.own, at).masterValues), spec.key) ?? "";
          const mark = answerMark(NONE, spec.key, value, ownValue(problems, spec.key));
          return (
            <div key={spec.key} className="live-box" data-live-key={spec.key}>
              <FieldInput spec={spec} name={"more-" + spec.key} value={value} problem={ownValue(problems, spec.key)} mark={mark} hint={spec.help ?? (mark === "quiet" ? (spec.optional ? "Not needed" : "No answer yet") : undefined)} onChange={(next) => void change((now) => ({ ...now, own: setOwnAnswer(now.own, at, "masterValues", spec.key, next) }))} />
            </div>
          );
        })}
      </div>
    </Card>
  );
}
