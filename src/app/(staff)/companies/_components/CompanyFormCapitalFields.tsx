"use client";

import { useState } from "react";
import { Field, TextInput } from "@/components/ui";
import type { CompanyFormCardProps } from "../_lib/company-form-card-props";
import { firstFieldError } from "../_lib/first-field-error";
import { FieldError } from "./FieldError";

// Paid-up capital fields: the amount paid up in dollars and the issued shares. The two go together: fill in both, or leave both
// blank to record none, so each one shows its red star as soon as the other has something in it. On the add page the shares
// start behind the More menu (the mockup asks for the amount only); they appear by themselves once either box is used.
export function CompanyFormCapitalFields({ values, errors, showShares = true }: CompanyFormCardProps & { showShares?: boolean }) {
  const [amount, setAmount] = useState(values.capAmount);
  const [shares, setShares] = useState(values.capShares);
  const typedAmount = amount.trim() !== "";
  const typedShares = shares.trim() !== "";
  return (
    <>
      <input type="hidden" name="shareCapitalId" value={values.shareCapitalId} />
      <Field label="Paid-up capital (S$)">
        <TextInput name="capAmount" inputMode="decimal" placeholder="e.g. 100000.00" defaultValue={values.capAmount} required={typedShares} onChange={(event) => setAmount(event.target.value)} />
        <FieldError name="paidUpCapital.totalValueCents" message={firstFieldError(errors, ["paidUpCapital.totalValueCents"])} />
      </Field>
      {showShares || typedAmount || typedShares ? (
        <Field label="Issued shares">
          <TextInput name="capShares" inputMode="numeric" placeholder="e.g. 100000" defaultValue={values.capShares} required={typedAmount} onChange={(event) => setShares(event.target.value)} />
          <span className="foot-note">Needed together with the paid-up capital. Leave both blank to record none.</span>
          <FieldError name="paidUpCapital.numberOfShares" message={firstFieldError(errors, ["paidUpCapital.numberOfShares"])} />
        </Field>
      ) : (
        <input type="hidden" name="capShares" value={values.capShares} />
      )}
    </>
  );
}
