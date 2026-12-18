"use client";

import { Button, CountedTextInput, Field } from "@/components/ui";
import { FieldError } from "./FieldError";

export interface CompanyNameFieldProps {
  value: string;
  onChange: (value: string) => void;
  onNew: () => void;
  error: string | undefined;
}

// The company name box, with New beside it: a new name with its effective date, keeping the old name as a former name.
// Typo fixes are made in the box itself and saved with the rest of the form.
export function CompanyNameField({ value, onChange, onNew, error }: CompanyNameFieldProps) {
  return (
    <div className="co-name-row">
      <Field label="Name">
        <CountedTextInput name="name" limit={200} required value={value} onChange={(event) => onChange(event.target.value)} />
        <FieldError name="name" message={error} />
      </Field>
      <Button
        size="sm"
        aria-haspopup="dialog"
        aria-label="New company name"
        title="Record a new company name and keep the old one as a former name"
        onClick={onNew}
      >
        New
      </Button>
    </div>
  );
}
