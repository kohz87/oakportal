import type { FieldSpec, FieldType } from "@/lib/templates/fields/field-spec";
import type { OakDocPersonField, OakDocPersonFieldType } from "@/lib/templates/oak-doc/person-field-types";
import { FieldInput } from "./FieldInput";

const FIELD_TYPE: Record<OakDocPersonFieldType, FieldType> = { text: "text", number: "number", currency: "currency", date: "date" };

export interface PersonAnswerBoxesProps {
  fields: readonly OakDocPersonField[];
  answers: Readonly<Record<string, string>>;
  /** Makes each box's name unique on the page. */
  idPrefix: string;
  /** What is wrong with this person's answers, by field. */
  problems?: Readonly<Record<string, string>>;
  onAnswer: (field: string, value: string) => void;
}

// What one listed person is asked: a box for each question.
export function PersonAnswerBoxes({ fields, answers, idPrefix, problems = {}, onAnswer }: PersonAnswerBoxesProps) {
  return fields.map((field) => {
    const spec: FieldSpec = { key: field.key, label: field.label + (field.required ? "" : " (optional)"), type: FIELD_TYPE[field.type], choices: [], source: "stored" };
    return <FieldInput key={field.key} spec={spec} problem={problems[field.key]} name={idPrefix + field.key} value={answers[field.key] ?? ""} onChange={(value) => onAnswer(field.key, value)} />;
  });
}
