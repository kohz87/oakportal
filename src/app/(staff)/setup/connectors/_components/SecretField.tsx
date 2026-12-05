import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Field, TextInput } from "@/components/ui";

export interface SecretFieldProps {
  name: string;
  label: string;
  isSet: boolean;
  optional?: boolean;
  errors?: string[];
}

// A secret input. It is never filled from the server: a saved secret shows as "set", and a blank input keeps it.
export function SecretField({ name, label, isSet, optional, errors }: SecretFieldProps) {
  return (
    <Field label={label}>
      <TextInput
        name={name}
        type="password"
        autoComplete="new-password"
        placeholder={isSet ? "••••• set" : ""}
        required={!optional && !isSet}
      />
      <FieldMessages name={name} messages={errors} />
      <span className="s">
        {isSet ? "A value is saved. Leave blank to keep it, or type a new one to replace it." : optional ? "Optional." : "Not set yet."}
      </span>
    </Field>
  );
}
