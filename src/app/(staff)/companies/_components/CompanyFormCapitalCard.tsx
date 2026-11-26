import { Card, Field, TextInput } from "@/components/ui";
import type { CompanyFormCardProps } from "../_lib/company-form-card-props";
import { firstFieldError } from "../_lib/first-field-error";
import { FieldError } from "./FieldError";

// Paid-up capital: issued shares and the amount paid up in dollars. Leave both blank to record none.
export function CompanyFormCapitalCard({ values, errors }: CompanyFormCardProps) {
  return (
    <Card title="Paid-up capital">
      <input type="hidden" name="shareCapitalId" value={values.shareCapitalId} />
      <div className="grid co-field-grid">
        <Field label="Issued shares">
          <TextInput name="capShares" inputMode="numeric" placeholder="100000" defaultValue={values.capShares} />
          <FieldError message={firstFieldError(errors, ["paidUpCapital.numberOfShares"])} />
        </Field>
        <Field label="Paid-up amount (S$)">
          <TextInput name="capAmount" inputMode="decimal" placeholder="100000.00" defaultValue={values.capAmount} />
          <FieldError message={firstFieldError(errors, ["paidUpCapital.totalValueCents"])} />
        </Field>
      </div>
    </Card>
  );
}
