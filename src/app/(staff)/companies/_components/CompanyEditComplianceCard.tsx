import { Card, Field, SelectInput, TextInput, WarnedDateInput, type SelectOption } from "@/components/ui";
import { ENTITY_TYPE_OPTIONS, FYE_OPTIONS } from "../_lib/company-options";
import type { CompanyEditDefaults } from "../_lib/company-types";
import { firstFieldError } from "../_lib/first-field-error";
import { CompanyFormFyeField } from "./CompanyFormFyeField";
import { CompanyStatusField } from "./CompanyStatusField";
import { FieldError } from "./FieldError";

const FYE_WITH_BLANK: readonly SelectOption[] = [{ value: "", label: "Not set" }, ...FYE_OPTIONS];

export interface CompanyEditComplianceCardProps {
  values: CompanyEditDefaults;
  errors: Record<string, string[]> | undefined;
  /** The year end the company had when the page opened: changing it asks why. */
  originalFye: string;
}

// Compliance: entity type, incorporation date, status, the financial year end and the first financial year end (year).
export function CompanyEditComplianceCard({ values, errors, originalFye }: CompanyEditComplianceCardProps) {
  return (
    <Card title="Compliance" className="co-edit-compliance">
      <div className="co-edit-fields">
        <div className="co-row co-row-1">
          <Field label="Entity type">
            <SelectInput name="entityType" options={ENTITY_TYPE_OPTIONS} defaultValue={values.entityType} />
            <FieldError name="entityType" message={firstFieldError(errors, ["entityType"])} />
          </Field>
        </div>
        <div className="co-row">
          <Field label="Incorporated date">
            <WarnedDateInput name="incorporationDate" inPast defaultValue={values.incorporationDate} />
            <FieldError name="incorporationDate" message={firstFieldError(errors, ["incorporationDate"])} />
          </Field>
          <Field label="Status">
            <CompanyStatusField defaultValue={values.status} />
            <FieldError name="status" message={firstFieldError(errors, ["status"])} />
          </Field>
        </div>
        <div className="co-row">
          <CompanyFormFyeField
            key={values.fye + "|" + (values.fyeChange ?? "") + "|" + (values.fyeClearReason ?? "")}
            values={values}
            errors={errors}
            editing
            options={FYE_WITH_BLANK}
            original={originalFye}
          />
          <Field label="First financial year end (year)">
            <TextInput name="firstFyeYear" inputMode="numeric" maxLength={4} autoComplete="off" placeholder="Not recorded" defaultValue={values.firstFyeYear} />
            <span className="foot-note">Changing it confirms the first financial period.</span>
            <FieldError name="firstFinancialYear" message={firstFieldError(errors, ["firstFinancialYear"])} />
          </Field>
        </div>
      </div>
    </Card>
  );
}
