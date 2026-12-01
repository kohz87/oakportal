"use client";

import { useState } from "react";
import { Field, SelectInput, TextInput, type SelectOption } from "@/components/ui";
import { allFieldErrors } from "../_lib/all-field-errors";
import type { CompanyFormCardProps } from "../_lib/company-form-card-props";
import { fyeValueLabel } from "../_lib/fye-value-label";
import { firstFieldError } from "../_lib/first-field-error";
import { FieldError } from "./FieldError";

// The financial year end select. When editing and the value is changed, staff must say whether the company changed its
// year end (past periods and deadlines stay) or the old one was wrong (nothing is kept). Choosing "Not set" for a company
// that had a year end asks for a written reason.
export function CompanyFormFyeField({ values, errors, editing, options, original }: CompanyFormCardProps & { options: readonly SelectOption[]; original: string }) {
  const [fye, setFye] = useState(values.fye);
  const choice = values.fyeChange;
  // A stored year end that is not in the list (29 Feb, or a day that is not a month end) is added so the form opens with it selected.
  const shown = [original, values.fye].find((v) => v !== "" && !options.some((o) => (typeof o === "string" ? o : o.value) === v));
  const allOptions = shown ? [...options, { value: shown, label: fyeValueLabel(shown) }] : options;
  // Setting a year end for the first time needs no reason; changing one asks why; clearing one asks for a written reason.
  const clearing = editing && fye === "" && original !== "";
  const changed = editing && fye !== original && fye !== "" && original !== "";
  return (
    <>
    <Field label="Financial year end">
      <SelectInput name="fye" options={allOptions} value={fye} onChange={(event) => setFye(event.target.value)} />
      {changed ? (
        <fieldset className="fye-change">
          <legend>Why is the year end changing?</legend>
          <label>
            <input type="radio" name="fyeChange" value="changed" required defaultChecked={choice === "changed"} /> The company changed its financial year end: keep past periods and their deadlines
          </label>
          <label>
            <input type="radio" name="fyeChange" value="corrected" required defaultChecked={choice === "corrected"} /> The old year end was wrong: correct it
          </label>
        </fieldset>
      ) : null}
      <FieldError name={["financialYearEndDay", "financialYearEndMonth"]} message={allFieldErrors(errors, ["financialYearEndDay", "financialYearEndMonth"])} />
    </Field>
    {clearing ? (
      <Field label="Why is the year end being cleared?">
        <TextInput name="fyeClearReason" required minLength={5} maxLength={200} defaultValue={values.fyeClearReason ?? ""} placeholder="For example, the company has not yet confirmed its year end" />
        <FieldError name="fyeClearReason" message={firstFieldError(errors, ["fyeClearReason"])} />
      </Field>
    ) : null}
    </>
  );
}
