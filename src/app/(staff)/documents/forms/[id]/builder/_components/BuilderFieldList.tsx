import type { EditableField } from "./FieldGeneralForm";
import { BuilderFieldRow } from "./BuilderFieldRow";
import type { FormPresetOption } from "./preset-option";

export interface BuilderFieldListProps {
  formId: string;
  fields: EditableField[];
  presets: FormPresetOption[];
}

// The questions in order. Each question can be opened, moved or removed; conditions may only point at earlier questions.
export function BuilderFieldList({ formId, fields, presets }: BuilderFieldListProps) {
  if (fields.length === 0) {
    return <p className="foot-note">No questions yet. Add the first one below.</p>;
  }
  return (
    <div className="list">
      {fields.map((field, index) => (
        <BuilderFieldRow
          key={field.id}
          formId={formId}
          field={field}
          isFirst={index === 0}
          isLast={index === fields.length - 1}
          earlierFields={fields.slice(0, index).map((earlier) => ({ key: earlier.key, label: earlier.label ?? earlier.key }))}
          presets={presets}
        />
      ))}
    </div>
  );
}
