import { Card, Field, SelectInput, type SelectOption } from "@/components/ui";
import { FYE_OPTIONS } from "../_lib/company-options";
import type { CompanyFormCardProps } from "../_lib/company-form-card-props";
import { firstFieldError } from "../_lib/first-field-error";
import { FieldError } from "./FieldError";

const FYE_WITH_BLANK: readonly SelectOption[] = [{ value: "", label: "Not set" }, ...FYE_OPTIONS];

export interface CompanyFormComplianceCardProps extends CompanyFormCardProps {
  ownerOptions: readonly SelectOption[];
}

// Financial year end and the owner of the client.
export function CompanyFormComplianceCard({ values, errors, ownerOptions }: CompanyFormComplianceCardProps) {
  return (
    <Card title="Compliance">
      <div className="grid co-field-grid">
        <Field label="Financial year end">
          <SelectInput name="fye" options={FYE_WITH_BLANK} defaultValue={values.fye} />
          <FieldError message={firstFieldError(errors, ["financialYearEndDay", "financialYearEndMonth"])} />
        </Field>
        <Field label="Owner">
          <SelectInput name="ownerUserId" options={ownerOptions} defaultValue={values.ownerUserId} />
          <FieldError message={firstFieldError(errors, ["ownerUserId"])} />
        </Field>
      </div>
    </Card>
  );
}
