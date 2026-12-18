"use client";

import { useEffect, useState } from "react";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { Button, Field, TextInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { updateShareCapitalAction } from "../actions/update-share-capital-action";
import { formErrorText } from "./form-error-text";
import { formErrors } from "./form-errors";
import { FieldErrorText } from "./FieldErrorText";
import { FormMessage } from "./FormMessage";

export interface ShareCapitalEditFormProps {
  companyId: string;
  /** The line being edited ("" for none: saving adds the company's first line, an ordinary paid-up one in SGD). */
  shareCapitalId: string;
  /** What the line is, shown (not editable) above the boxes, such as "Ordinary, USD, paid up". */
  lineName: string;
  /** The line's own currency code; the amount is in it and it is never changed here. */
  currency: string;
  amount: string;
  shares: string;
  onDone: () => void;
}

const AMOUNT_KEY = "paidUpCapital.totalValueCents";
const SHARES_KEY = "paidUpCapital.numberOfShares";

// One line's amount in dollars and its issued shares. The class, currency and flags are shown and kept.
export function ShareCapitalEditForm({ companyId, shareCapitalId, lineName, currency, amount, shares, onDone }: ShareCapitalEditFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(updateShareCapitalAction, null, "Share capital saved");
  const [typedAmount, setAmount] = useState(amount);
  const [typedShares, setShares] = useState(shares);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = formErrors(state);
  return (
    <form {...formProps} className="co-form">
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="shareCapitalId" value={shareCapitalId} />
      <p className="muted">{lineName}</p>
      <Field label={"Amount (" + currency + ")"}>
        <TextInput name="capAmount" inputMode="decimal" placeholder="e.g. 100000.00" required value={typedAmount} onChange={(event) => setAmount(event.target.value)} />
        <FieldErrorText name={AMOUNT_KEY} errors={errors[AMOUNT_KEY]} />
      </Field>
      <Field label="Issued shares">
        <TextInput name="capShares" inputMode="numeric" placeholder="e.g. 100000" required value={typedShares} onChange={(event) => setShares(event.target.value)} />
        <FieldErrorText name={SHARES_KEY} errors={errors[SHARES_KEY]} />
      </Field>
      <FormMessage message={formErrorText(state, [AMOUNT_KEY, SHARES_KEY])} />
      <div className="acts end dlg-foot">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          Save
        </Button>
      </div>
    </form>
  );
}
