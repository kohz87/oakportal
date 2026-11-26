import { Card, EmptyState } from "@/components/ui";
import { FIELD_TYPE_LABEL } from "../../../_lib/field-type-label";
import type { EditableField } from "./FieldGeneralForm";

// What a respondent sees, one question at a time. Inputs are shown but disabled.
export function FormPreviewCard({ title, fields }: { title: string; fields: EditableField[] }) {
  return (
    <Card title="Preview" subtitle={title}>
      {fields.length === 0 ? (
        <EmptyState title="Nothing to preview yet" description="Add a question to see the form as people will see it." />
      ) : (
        <div className="stack">
          {fields.map((field) => (
            <label key={field.id} className="field">
              <span>
                {field.label ?? "Untitled question"}
                {field.isRequired ? " *" : ""}
              </span>
              {field.type === "LONG_TEXT" || field.type === "PARAGRAPH" ? (
                <textarea className="input" disabled rows={2} aria-label={FIELD_TYPE_LABEL[field.type]} />
              ) : field.type === "SINGLE_CHOICE" || field.type === "DROPDOWN" || field.type === "MULTIPLE_CHOICE" ? (
                <select className="input" disabled aria-label={FIELD_TYPE_LABEL[field.type]}>
                  {field.choices.map((choice) => (
                    <option key={choice}>{choice}</option>
                  ))}
                </select>
              ) : (
                <input className="input" disabled aria-label={FIELD_TYPE_LABEL[field.type]} />
              )}
            </label>
          ))}
        </div>
      )}
    </Card>
  );
}
