import { Card, Field, TextInput } from "@/components/ui";
import type { CompanyEditDefaults } from "../_lib/company-types";
import { firstFieldError } from "../_lib/first-field-error";
import { CompanyEditSsicRow } from "./CompanyEditSsicRow";
import { CompanyNameField } from "./CompanyNameField";

export interface CompanyEditIdentityCardProps {
  values: CompanyEditDefaults;
  errors: Record<string, string[]> | undefined;
  name: string;
  onNameChange: (value: string) => void;
  onNewName: () => void;
}

// Identity: the UEN (locked), the name, and the primary and secondary activity codes. Spans two columns on a wide screen.
export function CompanyEditIdentityCard({ values, errors, name, onNameChange, onNewName }: CompanyEditIdentityCardProps) {
  return (
    <Card title="Identity" className="co-span-2">
      <div className="co-edit-fields">
        <div className="co-row">
          <Field label="UEN (locked)">
            <TextInput readOnly aria-readonly="true" defaultValue={values.uen} title="The UEN is set by ACRA and cannot be changed here." />
          </Field>
          <CompanyNameField value={name} onChange={onNameChange} onNew={onNewName} error={firstFieldError(errors, ["name"])} />
        </div>
        <CompanyEditSsicRow kind="primary" values={values} errors={errors} />
        <CompanyEditSsicRow kind="secondary" values={values} errors={errors} />
      </div>
    </Card>
  );
}
