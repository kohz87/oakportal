import { Card, CountedTextInput, DateInput, Field, SelectInput, TextInput } from "@/components/ui";
import { CompanyStatusField } from "./CompanyStatusField";
import { ENTITY_TYPE_OPTIONS } from "../_lib/company-options";
import type { CompanyFormCardProps } from "../_lib/company-form-card-props";
import { firstFieldError } from "../_lib/first-field-error";
import { FieldError } from "./FieldError";


// Identity fields. The UEN is shown but not changed once the company exists.
export function CompanyFormIdentityCard({ values, errors, editing }: CompanyFormCardProps) {
  return (
    <Card title="Identity">
      <div className="grid co-field-grid">
        <Field label={editing ? "UEN (locked, cannot be changed)" : "UEN"}>
          {editing ? (
            <TextInput readOnly aria-readonly="true" defaultValue={values.uen} title="The UEN is set by ACRA and cannot be changed here." />
          ) : (
            <TextInput name="uen" required placeholder="e.g. 202512345A" defaultValue={values.uen} />
          )}
          <FieldError message={firstFieldError(errors, ["uen"])} />
        </Field>
        <Field label="Name">
          <CountedTextInput name="name" limit={200} required placeholder="e.g. Example Pte. Ltd." defaultValue={values.name} />
          <FieldError message={firstFieldError(errors, ["name"])} />
        </Field>
        <Field label="Entity type">
          <SelectInput name="entityType" options={ENTITY_TYPE_OPTIONS} defaultValue={values.entityType} />
          <FieldError message={firstFieldError(errors, ["entityType"])} />
        </Field>
        <Field label="Status">
          <CompanyStatusField defaultValue={values.status} />
          <FieldError message={firstFieldError(errors, ["status"])} />
        </Field>
        <Field label="Incorporation date">
          <DateInput name="incorporationDate" defaultValue={values.incorporationDate} />
          <FieldError message={firstFieldError(errors, ["incorporationDate"])} />
        </Field>
      </div>
    </Card>
  );
}
