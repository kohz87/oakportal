import { Field, TextInput } from "@/components/ui";
import { fieldText } from "../_lib/field-value";
import type { ConnectorFieldProps } from "./connector-field-props";
import { SecretField } from "./SecretField";

// The MAS exchange-rate endpoint and its optional key.
export function MasRatesFields({ values, secretsSet }: ConnectorFieldProps) {
  return (
    <>
      <Field label="Rate endpoint">
        <TextInput name="endpoint" type="url" defaultValue={fieldText(values, "endpoint")} required />
      </Field>
      <SecretField name="apiKey" label="API key" isSet={secretsSet.apiKey === true} optional />
    </>
  );
}
