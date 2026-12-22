import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Field, SelectInput, TextInput } from "@/components/ui";
import { AI_PURPOSES } from "@/server/connectors/provider-schemas";
import { fieldText } from "../_lib/field-value";
import { purposeModelText } from "../_lib/purpose-model-text";
import type { ConnectorFieldProps } from "./connector-field-props";
import { SecretField } from "./SecretField";

const PURPOSE_LABELS: Record<(typeof AI_PURPOSES)[number], string> = {
  "bizfile-extraction": "BizFile extraction",
  "signature-placement": "Signature placement",
  "form-review": "Form response review",
};

// The AI provider, its key, the default model, and an optional model for each purpose.
export function AiFields({ values, secretsSet, errors }: ConnectorFieldProps) {
  return (
    <>
      <Field label="Provider">
        <SelectInput
          name="provider"
          defaultValue={fieldText(values, "provider") || "openrouter"}
          options={[
            { value: "openrouter", label: "OpenRouter" },
            { value: "anthropic", label: "Anthropic (not available yet)", disabled: true },
            { value: "openai", label: "OpenAI (not available yet)", disabled: true },
          ]}
        />
        <FieldMessages name="provider" messages={errors.provider} />
      </Field>
      <p className="mut">Only OpenRouter works today. It can reach Anthropic and OpenAI models, so choose one of their models below.</p>
      <SecretField name="apiKey" label="API key" isSet={secretsSet.apiKey === true} errors={errors.apiKey} />
      <Field label="Default model">
        <TextInput name="defaultModel" defaultValue={fieldText(values, "defaultModel")} placeholder="provider/model-name" required />
        <FieldMessages name="defaultModel" messages={errors.defaultModel} />
      </Field>
      {AI_PURPOSES.map((purpose) => (
        <Field key={purpose} label={"Model for " + PURPOSE_LABELS[purpose]}>
          <TextInput
            name={"purpose_" + purpose}
            defaultValue={purposeModelText(values, purpose)}
            placeholder="Blank uses the default model"
          />
          <FieldMessages name={["purpose_" + purpose, "purposeModels"]} messages={errors["purpose_" + purpose] ?? errors.purposeModels} />
        </Field>
      ))}
    </>
  );
}
