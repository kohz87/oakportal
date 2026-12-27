"use client";

import { useState, type FormEvent } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Button, Field, type SelectOption } from "@/components/ui";
import { NO_CLIENT_CHOSEN } from "./no-client-chosen";

export interface AgreementCompanyPickerProps {
  options: readonly SelectOption[];
  companyId?: string;
  /** Kept in the address when another client is chosen (batchBackHref). */
  back?: string | null;
}

// Step one of a new agreement: pick the client. A plain GET form puts the company in the address, so the form below it loads that company's officers.
// The browser's own "Please fill out this field" bubble is off (noValidate); Continue with no client shows the app's message under the field.
export function AgreementCompanyPicker({ options, companyId, back = null }: AgreementCompanyPickerProps) {
  const [chosen, setChosen] = useState(companyId ?? "");
  const [missing, setMissing] = useState(false);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (chosen) return;
    event.preventDefault();
    setMissing(true);
    event.currentTarget.querySelector<HTMLElement>('input:not([type="hidden"])')?.focus();
  };
  return (
    <form method="get" className="money-form" aria-label="Choose the client" noValidate onSubmit={onSubmit}>
      {back ? <input type="hidden" name="back" value={back} /> : null}
      <Field label="Client">
        <CompanyPicker
          name="companyId"
          options={options}
          defaultValue={companyId}
          required
          placeholder="Search for the client"
          onChange={(value) => {
            setChosen(value);
            if (value) setMissing(false);
          }}
        />
        {missing ? <FieldMessages name="companyId" messages={[NO_CLIENT_CHOSEN]} /> : null}
      </Field>
      <div className="acts">
        {/* With a client chosen, the main button is the one that starts the agreement, in the form below. */}
        <Button type="submit" variant={companyId ? "default" : "primary"}>{companyId ? "Change client" : "Continue"}</Button>
      </div>
    </form>
  );
}
