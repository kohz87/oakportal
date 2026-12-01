import type { ReactNode } from "react";
import { Card, Field, SelectInput, type SelectOption } from "@/components/ui";
import { FYE_OPTIONS } from "../_lib/company-options";
import type { CompanyFormCardProps } from "../_lib/company-form-card-props";
import { firstFieldError } from "../_lib/first-field-error";
import { CompanyFormCapitalFields } from "./CompanyFormCapitalFields";
import { CompanyFormFyeField } from "./CompanyFormFyeField";
import { FieldError } from "./FieldError";

const FYE_WITH_BLANK: readonly SelectOption[] = [{ value: "", label: "Not set" }, ...FYE_OPTIONS];

export interface CompanyFormComplianceCardProps extends CompanyFormCardProps {
  ownerOptions: readonly SelectOption[];
  /** The Cancel and Create buttons, when they sit in this card (mockup). */
  actions?: ReactNode;
  /** False on the add page until More is used: the issued shares then travel as a hidden field. */
  showShares?: boolean;
  /** The year end the company had when the form opened (edit only): changing it asks why. */
  originalFye?: string;
}

// "Compliance and capital" (mockup): financial year end, paid-up capital, issued shares and owner, in the mockup's order.
export function CompanyFormComplianceCard({ values, errors, editing, ownerOptions, actions, showShares = true, originalFye }: CompanyFormComplianceCardProps) {
  return (
    <Card title="Compliance and capital">
      <div className="grid co-field-grid">
        <CompanyFormFyeField key={values.fye + "|" + (values.fyeChange ?? "") + "|" + (values.fyeClearReason ?? "")} values={values} errors={errors} editing={editing} options={FYE_WITH_BLANK} original={originalFye ?? values.fye} />
        <CompanyFormCapitalFields values={values} errors={errors} editing={editing} showShares={showShares} />
        <Field label="Owner">
          <SelectInput name="ownerUserId" options={ownerOptions} defaultValue={values.ownerUserId} />
          <FieldError name="ownerUserId" message={firstFieldError(errors, ["ownerUserId"])} />
        </Field>
      </div>
      {actions}
    </Card>
  );
}
