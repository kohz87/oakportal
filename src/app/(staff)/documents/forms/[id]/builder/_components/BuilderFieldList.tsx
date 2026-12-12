import type { EditableField } from "../_lib/editable-field";
import { BuilderFieldRow } from "./BuilderFieldRow";
import type { FormPresetOption } from "./preset-option";
import { groupFieldsBySection } from "../_lib/group-fields-by-section";

export interface BuilderFieldListProps {
  formId: string;
  fields: EditableField[];
  presets: FormPresetOption[];
}

// The questions in order, under a heading per section (a page break starts a section). Each row opens the editor;
// conditions may only point at earlier questions.
export function BuilderFieldList({ formId, fields, presets }: BuilderFieldListProps) {
  if (fields.length === 0) {
    return <p className="foot-note">No questions yet. Use Add field below.</p>;
  }
  const indexOf = new Map(fields.map((field, index) => [field.id, index]));
  return (
    <>
      {groupFieldsBySection(fields).map((section, sectionIndex) => (
        <div key={sectionIndex} className="frm-section">
          {section.title ? <h3>{section.title}</h3> : null}
          {section.fields.map((field) => {
            const index = indexOf.get(field.id) ?? 0;
            return (
              <BuilderFieldRow
                key={field.id}
                formId={formId}
                field={field}
                isFirst={index === 0}
                isLast={index === fields.length - 1}
                earlierFields={fields.slice(0, index).map((earlier) => ({ key: earlier.key, label: earlier.label ?? earlier.key, choices: earlier.ruleChoices }))}
                presets={presets}
              />
            );
          })}
        </div>
      ))}
    </>
  );
}
