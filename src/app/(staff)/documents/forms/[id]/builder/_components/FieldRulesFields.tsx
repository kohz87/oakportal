import { fileNameQuestions } from "../../../_lib/file-name-questions";
import { rulesEditorView } from "../_lib/rules-editor-view";
import type { EditableField } from "../_lib/editable-field";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import { RulesAnswerType } from "./RulesAnswerType";
import { RulesDateFields } from "./RulesDateFields";
import { RulesDefaultField } from "./RulesDefaultField";
import { RulesKeptNote } from "./RulesKeptNote";
import { RulesNumberFields } from "./RulesNumberFields";
import { RulesPhoneFields } from "./RulesPhoneFields";
import { RulesTextFields } from "./RulesTextFields";
import { RulesTimeZoneFields } from "./RulesTimeZoneFields";
import { RulesUploadFields } from "./RulesUploadFields";
import { UploadFileNameField } from "./UploadFileNameField";

export interface FieldRulesFieldsProps {
  field: EditableField & { rules: FieldValidation };
  dateFields: { key: string; label: string }[];
  /** Every question of the form: the file name box of an upload question can insert their answers. */
  allFields: EditableField[];
}

// The Rules tab of a question: the answer type and the checks that fit it, the default, and an upload question's file name and limits. The stored rules
// travel in hidden fields so the save writes only what changed (readRulesPatch). A choice question shows an empty line.
export function FieldRulesFields({ field, dateFields, allFields }: FieldRulesFieldsProps) {
  const view = rulesEditorView(field);
  const { rules } = field;
  if (field.inputType === "shareholding_list" || field.inputType === "position_list") {
    return <p className="foot-note">The rules for this kind of answer are kept as imported.</p>;
  }
  if (!Object.values(view).some(Boolean)) return <p className="foot-note">No rules for this kind of question.</p>;
  return (
    <div className="stack">
      <input type="hidden" name="originalRules" value={JSON.stringify(rules)} />
      <input type="hidden" name="originalInputType" value={field.inputType ?? ""} />
      {view.answerType ? <RulesAnswerType value={field.inputType ?? "text"} /> : null}
      {view.text ? <RulesTextFields rules={rules} /> : null}
      {view.number ? <RulesNumberFields rules={rules} /> : null}
      {view.date ? <RulesDateFields rules={rules} dateFields={dateFields} /> : null}
      {view.phone ? <RulesPhoneFields rules={rules} /> : null}
      {view.timeZone ? <RulesTimeZoneFields rules={rules} /> : null}
      {view.defaultValue ? <RulesDefaultField rules={rules} inputType={field.inputType ?? null} multiline={field.type === "LONG_TEXT"} choices={field.type === "DROPDOWN" ? (field.ruleChoices ?? []) : undefined} /> : null}
      {view.upload ? (
        <UploadFileNameField
          value={rules.uploadFileNameTemplate ?? ""}
          questions={fileNameQuestions(allFields, new Set(allFields.filter((other) => other.sectionTitle).map((other) => other.key)))}
          keys={allFields.map((other) => other.key)}
        />
      ) : null}
      {view.upload ? <RulesUploadFields rules={rules} /> : null}
      <RulesKeptNote rules={rules} />
    </div>
  );
}
