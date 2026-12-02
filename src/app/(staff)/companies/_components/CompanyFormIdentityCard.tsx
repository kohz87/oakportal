import { useId } from "react";
import { Card, CountedTextInput, Field, SelectInput, TextInput, WarnedDateInput } from "@/components/ui";
import { CompanyStatusField } from "./CompanyStatusField";
import { ENTITY_TYPE_OPTIONS } from "../_lib/company-options";
import type { CompanyFormCardProps } from "../_lib/company-form-card-props";
import { firstFieldError } from "../_lib/first-field-error";
import { FieldError } from "./FieldError";


// Identity fields. The UEN is shown but not changed once the company exists.
export function CompanyFormIdentityCard({ values, errors, editing }: CompanyFormCardProps) {
  const uenHintId = useId();
  const uenErrorId = useId();
  const uenError = firstFieldError(errors, ["uen"]);
  return (
    <Card title="Identity">
      <div className="grid co-field-grid">
        <Field label={editing ? "UEN (locked, cannot be changed)" : "UEN"}>
          {editing ? (
            <TextInput readOnly aria-readonly="true" defaultValue={values.uen} title="The UEN is set by ACRA and cannot be changed here." />
          ) : (
            <TextInput name="uen" required placeholder="e.g. 202512345A" defaultValue={values.uen} aria-describedby={uenError ? uenErrorId : uenHintId} aria-invalid={uenError ? true : undefined} />
          )}
          {editing || uenError ? null : (
            <span id={uenHintId} className="foot-note">
              8 to 10 letters and numbers with no spaces, for example 202512345A.
            </span>
          )}
          <FieldError id={uenErrorId} name="uen" message={uenError} />
        </Field>
        <Field label="Name">
          <CountedTextInput name="name" limit={200} required placeholder="e.g. Example Pte. Ltd." defaultValue={values.name} />
          <FieldError name="name" message={firstFieldError(errors, ["name"])} />
        </Field>
        <Field label="Entity type">
          <SelectInput name="entityType" options={ENTITY_TYPE_OPTIONS} defaultValue={values.entityType} />
          <FieldError name="entityType" message={firstFieldError(errors, ["entityType"])} />
        </Field>
        <Field label="Status">
          <CompanyStatusField defaultValue={values.status} />
          <FieldError name="status" message={firstFieldError(errors, ["status"])} />
        </Field>
        <Field label="Incorporation date">
          <WarnedDateInput name="incorporationDate" inPast defaultValue={values.incorporationDate} />
          <FieldError name="incorporationDate" message={firstFieldError(errors, ["incorporationDate"])} />
        </Field>
      </div>
    </Card>
  );
}
