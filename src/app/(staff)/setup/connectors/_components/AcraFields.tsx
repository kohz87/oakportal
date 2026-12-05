import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Field, TextInput } from "@/components/ui";
import { fieldText } from "../_lib/field-value";
import type { ConnectorFieldProps } from "./connector-field-props";
import { SecretField } from "./SecretField";

// The data.gov.sg dataset that holds ACRA company data, and an optional key.
export function AcraFields({ values, secretsSet, errors }: ConnectorFieldProps) {
  return (
    <>
      <Field label="Dataset ID">
        <TextInput name="datasetId" defaultValue={fieldText(values, "datasetId")} required />
        <FieldMessages name="datasetId" messages={errors.datasetId} />
      </Field>
      <SecretField name="apiKey" label="API key" isSet={secretsSet.apiKey === true} optional errors={errors.apiKey} />
    </>
  );
}
