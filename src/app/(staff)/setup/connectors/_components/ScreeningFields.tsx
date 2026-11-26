import { Field, TextInput } from "@/components/ui";
import { fieldText } from "../_lib/field-value";
import type { ConnectorFieldProps } from "./connector-field-props";
import { SecretField } from "./SecretField";

// The Sentroweb screening service: its base address and the API key.
export function ScreeningFields({ values, secretsSet }: ConnectorFieldProps) {
  return (
    <>
      <Field label="Base address">
        <TextInput name="baseUrl" type="url" defaultValue={fieldText(values, "baseUrl")} required />
      </Field>
      <SecretField name="apiKey" label="API key" isSet={secretsSet.apiKey === true} />
    </>
  );
}
