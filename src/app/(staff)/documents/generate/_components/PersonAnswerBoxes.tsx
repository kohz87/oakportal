import { ownValue } from "@/lib/own-value";
import type { FieldSpec, FieldType } from "@/lib/templates/fields/field-spec";
import type { OakDocPersonField, OakDocPersonFieldType } from "@/lib/templates/oak-doc/person-field-types";
import type { AnswerMark } from "../../_live/_lib/answer-mark";
import { FieldInput } from "./FieldInput";

const FIELD_TYPE: Record<OakDocPersonFieldType, FieldType> = { text: "text", number: "number", currency: "currency", date: "date" };

export interface PersonAnswerBoxesProps {
  fields: readonly OakDocPersonField[];
  answers: Readonly<Record<string, string>>;
  /** Makes each box's name unique on the page. */
  idPrefix: string;
  /** What is wrong with this person's answers, by field. */
  problems?: Readonly<Record<string, string>>;
  /** How each answer stands, beside a document that is being edited. */
  markOf?: (field: string) => AnswerMark;
  onAnswer: (field: string, value: string) => void;
}

// What one listed person is asked: a box for each question.
export function PersonAnswerBoxes({ fields, answers, idPrefix, problems = {}, markOf, onAnswer }: PersonAnswerBoxesProps) {
  return fields.map((field) => {
    const spec: FieldSpec = { key: field.key, label: field.label + (field.required || field.needed ? "" : " (optional)"), type: FIELD_TYPE[field.type], choices: [], source: "stored" };
    return <FieldInput key={field.key} spec={spec} problem={ownValue(problems, field.key)} mark={markOf?.(field.key)} hint={markOf?.(field.key) === "open" ? <span className="live-open">No answer yet</span> : undefined} name={idPrefix + field.key} value={ownValue(answers, field.key) ?? ""} onChange={(value) => onAnswer(field.key, value)} />;
  });
}
