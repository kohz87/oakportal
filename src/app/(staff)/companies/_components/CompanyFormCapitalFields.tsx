import { Field, TextInput } from "@/components/ui";
import type { CompanyFormCardProps } from "../_lib/company-form-card-props";
import { firstFieldError } from "../_lib/first-field-error";
import { FieldError } from "./FieldError";

// Paid-up capital fields: the amount paid up in dollars and the issued shares. Leave both blank to record none. On the
// add page the shares start behind the More menu (the mockup asks for the amount only); they stay in the form as a hidden field.
export function CompanyFormCapitalFields({ values, errors, showShares = true }: CompanyFormCardProps & { showShares?: boolean }) {
  return (
    <>
      <input type="hidden" name="shareCapitalId" value={values.shareCapitalId} />
      <Field label="Paid-up capital (S$)">
        <TextInput name="capAmount" inputMode="decimal" placeholder="e.g. 100000.00" defaultValue={values.capAmount} />
        <FieldError message={firstFieldError(errors, ["paidUpCapital.totalValueCents"])} />
      </Field>
      {showShares ? (
        <Field label="Issued shares">
          <TextInput name="capShares" inputMode="numeric" placeholder="e.g. 100000" defaultValue={values.capShares} />
          <FieldError message={firstFieldError(errors, ["paidUpCapital.numberOfShares"])} />
        </Field>
      ) : (
        <input type="hidden" name="capShares" value={values.capShares} />
      )}
    </>
  );
}
