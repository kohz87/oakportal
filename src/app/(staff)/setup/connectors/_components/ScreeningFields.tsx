import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Field, TextInput } from "@/components/ui";
import { fieldText } from "../_lib/field-value";
import type { ConnectorFieldProps } from "./connector-field-props";
import { SecretField } from "./SecretField";

// The Sentroweb screening service: its base address and the API key.
export function ScreeningFields({ values, secretsSet, errors }: ConnectorFieldProps) {
  return (
    <>
      <Field label="Base address">
        <TextInput name="baseUrl" type="url" defaultValue={fieldText(values, "baseUrl")} required />
        <FieldMessages name="baseUrl" messages={errors.baseUrl} />
      </Field>
      <SecretField name="apiKey" label="API key" isSet={secretsSet.apiKey === true} errors={errors.apiKey} />
    </>
  );
}
