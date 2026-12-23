import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { answerMark } from "../../_live/_lib/answer-mark";
import type { DocumentAt } from "../_lib/document-at";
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
  under: (key: string) => ReactNode;
}

// None of them is a blank on the page.
const NONE: ReadonlySet<string> = new Set();

// The questions with no place of their own in the text, because the answer decides what is printed or is written out as whole paragraphs. The page follows as
// soon as it is read again.
export function SetupMoreQuestions({ specs, at, state, change, problems, under }: SetupMoreQuestionsProps) {
  if (specs.length === 0) return null;
  const own = ownAnswers(state.own, at).masterValues ?? {};
  const answer = (key: string, value: string) => change((now) => (Object.hasOwn(ownAnswers(now.own, at).masterValues ?? {}, key) ? { ...now, own: setOwnAnswer(now.own, at, "masterValues", key, value) } : { ...now, masterValues: { ...now.masterValues, [key]: value } }));
  return (
    <Card title="What it says" subtitle="These answers decide what the text holds.">
      <div className="live-questions">
        {specs.map((spec) => {
          const value = own[spec.key] ?? state.masterValues[spec.key] ?? "";
          const mark = answerMark(NONE, spec.key, value);
          return (
            <div key={spec.key} className="live-box">
              <FieldInput spec={spec} name={"more-" + spec.key} value={value} problem={problems[spec.key]} mark={mark} hint={mark === "quiet" ? "No answer yet" : undefined} onChange={(next) => answer(spec.key, next)} />
              {under(spec.key)}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
