import { Card, Field, TextInput } from "@/components/ui";
import type { CompanyFormCardProps } from "../_lib/company-form-card-props";
import { firstFieldError } from "../_lib/first-field-error";
import { FieldError } from "./FieldError";


// Primary activity, as an SSIC code and its description.
export function CompanyFormActivityCard({ values, errors }: CompanyFormCardProps) {
  return (
    <Card title="Activity">
      <div className="grid co-field-grid">
        <Field label="Primary activity (SSIC)">
          <TextInput name="primarySsicCode" placeholder="62011" defaultValue={values.primarySsicCode} />
          <FieldError message={firstFieldError(errors, ["primarySsicCode"])} />
        </Field>
        <Field label="Activity description">
          <TextInput
            name="primarySsicDescription"
            placeholder="Software development"
            defaultValue={values.primarySsicDescription}
          />
          <FieldError message={firstFieldError(errors, ["primarySsicDescription"])} />
        </Field>
      </div>
    </Card>
  );
}
