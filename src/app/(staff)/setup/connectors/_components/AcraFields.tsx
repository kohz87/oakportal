import { Field } from "@/components/ui";
import type { ConnectorFieldProps } from "./connector-field-props";
import { SecretField } from "./SecretField";

// The ACRA records come from one fixed data.gov.sg collection, so the only setting is an optional API key.
// A key makes the sync faster: it waits 3 seconds between files instead of 13.
export function AcraFields({ secretsSet, errors }: ConnectorFieldProps) {
  return (
    <>
      <Field label="Data source">
        <span className="s">ACRA Information on Corporate Entities, from data.gov.sg. Nothing to set here.</span>
      </Field>
      <SecretField name="apiKey" label="data.gov.sg API key" isSet={secretsSet.apiKey === true} optional errors={errors.apiKey} />
      <span className="s">Optional. With a key the ACRA sync takes about 10 minutes; without one it is slower.</span>
    </>
  );
}
