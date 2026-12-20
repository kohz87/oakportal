// Which rule groups the question panel shows for a question: the answer type and its own checks, the default value, and the
// upload limits. A choice question, a list question or any other kind shows none (the tab is hidden or says so).
import { readInputType } from "@/lib/forms/input-type";

export interface RulesEditorView {
  answerType: boolean;
  text: boolean;
  number: boolean;
  date: boolean;
  phone: boolean;
  timeZone: boolean;
  defaultValue: boolean;
  upload: boolean;
}

export function rulesEditorView(field: { type: string; inputType?: string | null }): RulesEditorView {
  const kind = readInputType(field.inputType);
  const short = field.type === "SHORT_TEXT";
  const longText = field.type === "LONG_TEXT";
  const plainOrEmail = short && (kind === null || kind === "text" || kind === "email" || kind === "phone");
  // Only a question of one of the six plain answer types can be changed to another; an imported list or marker type is left as it is.
  const changeable = kind === null || ["text", "email", "phone", "number", "date", "time_timezone"].includes(kind);
  return {
    answerType: short && changeable,
    text: longText || plainOrEmail,
    number: short && kind === "number",
    date: short && kind === "date",
    phone: short && kind === "phone",
    timeZone: short && kind === "time_timezone",
    defaultValue: longText || field.type === "DROPDOWN" || (short && (plainOrEmail || kind === "number" || kind === "date")),
    upload: field.type === "FILE_UPLOAD",
  };
}
