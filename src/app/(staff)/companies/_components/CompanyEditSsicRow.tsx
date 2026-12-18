"use client";

import { useState } from "react";
import { Field, TextInput } from "@/components/ui";
import type { CompanyEditDefaults } from "../_lib/company-types";
import { firstFieldError } from "../_lib/first-field-error";
import { FieldError } from "./FieldError";
import { SsicCombobox } from "./SsicCombobox";

export interface CompanyEditSsicRowProps {
  kind: "primary" | "secondary";
  values: CompanyEditDefaults;
  errors: Record<string, string[]> | undefined;
}

// One SSIC pair on the edit page: the code (a searchable box) and the activity description, which choosing a code fills in
// (and which stays editable).
export function CompanyEditSsicRow({ kind, values, errors }: CompanyEditSsicRowProps) {
  const primary = kind === "primary";
  const codeKey = kind + "SsicCode";
  const descriptionKey = kind + "SsicDescription";
  const [description, setDescription] = useState(primary ? values.primarySsicDescription : values.secondarySsicDescription);
  const codeError = firstFieldError(errors, [codeKey]);
  const descriptionError = firstFieldError(errors, [descriptionKey]);
  return (
    <div className="co-row">
      <Field label={primary ? "Primary SSIC" : "Secondary SSIC"}>
        <SsicCombobox
          name={codeKey}
          defaultValue={primary ? values.primarySsicCode : values.secondarySsicCode}
          invalid={Boolean(codeError)}
          onChoose={(_code, chosen) => setDescription(chosen)}
        />
        <FieldError name={codeKey} message={codeError} />
      </Field>
      <Field label="Activity description">
        <TextInput name={descriptionKey} value={description} onChange={(event) => setDescription(event.target.value)} />
        <FieldError name={descriptionKey} message={descriptionError} />
      </Field>
    </div>
  );
}
