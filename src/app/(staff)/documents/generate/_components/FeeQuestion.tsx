"use client";

import { Field } from "@/components/ui/Field";
import { SelectInput } from "@/components/ui/SelectInput";
import type { CompanyAnswer, CompanySource, FeeQuestionSpec } from "@/lib/templates/company-answers/company-answer-types";
import { currentCompanyAnswer } from "@/lib/templates/company-answers/current-company-answer";
import type { AnswerMark } from "../../_live/_lib/answer-mark";
import { FieldInput } from "./FieldInput";

const OTHER = "other";

export interface FeeQuestionProps {
  question: FeeQuestionSpec;
  source: CompanySource;
  answer: CompanyAnswer | undefined;
  /** Unique on the page. */
  name: string;
  /** What is wrong with the typed amount. */
  problem?: string;
  mark?: AnswerMark;
  onAnswer: (answer: CompanyAnswer) => void;
}

// One fee, picked from the company's services, or another amount typed. A fee priced by quantity is listed but cannot be picked: it has no
// single amount. A company with no fees, or a person who may not see them, gets a plain amount box.
export function FeeQuestion({ question, source, answer, name, problem, mark, onAnswer }: FeeQuestionProps) {
  const fees = source.fees ?? [];
  const current = currentCompanyAnswer(question, source, answer, {});
  const typed = current && "text" in current ? current.text : null;
  const listed = fees.length > 0;
  const box = (
    <FieldInput
      spec={{ key: question.key, label: listed ? "Amount" : question.label, type: "currency", choices: [], source: "set" }}
      name={name + "-typed"}
      value={typed ?? ""}
      problem={problem}
      mark={mark}
      onChange={(text) => onAnswer({ text })}
    />
  );
  if (!listed) return <div className="company-question">{box}</div>;
  return (
    <div className="company-question">
      <Field label={question.label} className={mark && "mark-" + mark}>
        <SelectInput
          name={name}
          value={current && "fee" in current ? current.fee : typed !== null ? OTHER : ""}
          options={[
            { value: "", label: "Choose" },
            ...fees.map((fee) => ({ value: fee.id, label: fee.label, disabled: !fee.fixed, group: "Fees in the company's services" })),
            { value: OTHER, label: "Type another amount" },
          ]}
          onChange={(event) => {
            const value = event.target.value;
            onAnswer(value === "" ? { none: true } : value === OTHER ? { text: "" } : { fee: value });
          }}
        />
      </Field>
      {typed !== null ? <div className="company-question-other">{box}</div> : null}
    </div>
  );
}
