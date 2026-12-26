import { Field, SelectInput } from "@/components/ui";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { keysToGive, type TemplateKeys } from "@/server/generation/keys-to-give";
import { PlaceholderMappingTable, type AnswerChoice } from "./PlaceholderMappingTable";

export interface PrepareDocumentSettings {
  templateIds: string[];
  values: Record<string, string>;
}

export interface TemplateChoice extends TemplateKeys {
  id: string;
  name: string;
}

export interface PrepareDocumentStepFieldsProps {
  settings: PrepareDocumentSettings;
  templates: readonly TemplateChoice[];
  answerChoices: readonly AnswerChoice[];
  readOnly: boolean;
  onChange: (patch: Partial<PrepareDocumentSettings>) => void;
}

// The settings of "Prepare a document": the template, and where each of its placeholders takes its value from. The result is a draft a
// person checks; nothing is sent.
export function PrepareDocumentStepFields({ settings, templates, answerChoices, readOnly, onChange }: PrepareDocumentStepFieldsProps) {
  const templateId = settings.templateIds[0] ?? "";
  const template = templates.find((candidate) => candidate.id === templateId);
  return (
    <div className="stack">
      <Field label="Template">
        <SelectInput
          aria-label="Template"
          disabled={readOnly}
          value={templateId}
          options={[
            { value: "", label: "Choose a template" },
            ...templates.map((choice) => ({ value: choice.id, label: choice.name })),
            // A saved template that is not listed (removed, or not visible to the viewer) is not shown as another one.
            ...(templateId !== "" && !template ? [{ value: templateId, label: "A template that is not available" }] : []),
          ]}
          onChange={(event) => onChange({ templateIds: event.target.value === "" ? [] : [event.target.value], values: {} })}
        />
      </Field>
      {template ? (
        <PlaceholderMappingTable
          keys={keysToGive(template, Object.keys(settings.values))}
          takesOwnText={template.withText !== null}
          losesText={Object.hasOwn(settings.values, RESOLUTIONS_TEXT_KEY) && !keysToGive(template, [RESOLUTIONS_TEXT_KEY]).includes(RESOLUTIONS_TEXT_KEY)}
          values={settings.values}
          answerChoices={answerChoices}
          readOnly={readOnly}
          onChange={(values) => onChange({ values })}
        />
      ) : null}
    </div>
  );
}
