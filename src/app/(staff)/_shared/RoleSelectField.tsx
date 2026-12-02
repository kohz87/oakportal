"use client";

import { useState } from "react";
import { Field, SelectInput, TextInput } from "@/components/ui";
import { FieldMessages } from "./FieldMessages";
import { CONTACT_ROLES, OTHER_ROLE } from "@/lib/contacts/contact-role-options";

const OPTIONS = [{ value: "", label: "Choose a role" }, ...CONTACT_ROLES.map((role) => ({ value: role, label: role })), { value: OTHER_ROLE, label: "Other (type the role)" }];

export interface RoleSelectFieldProps {
  /** The messages for the role, shown under the field. */
  errors?: readonly string[];
}

// The Role field of a contact-to-company link: a drop-down of the usual roles, or Other with a box to type one. The value
// is posted as "relationship" either way.
export function RoleSelectField({ errors }: RoleSelectFieldProps) {
  const [choice, setChoice] = useState("");
  const other = choice === OTHER_ROLE;
  return (
    <>
      <Field label="Role">
        <SelectInput
          name={other ? undefined : "relationship"}
          value={choice}
          required
          onChange={(event) => setChoice(event.target.value)}
          options={OPTIONS}
          aria-invalid={!other && errors?.length ? true : undefined}
        />
        {other ? null : <FieldMessages name="relationship" messages={errors} />}
      </Field>
      {other ? (
        <Field label="Other role">
          <TextInput name="relationship" required maxLength={60} autoComplete="off" placeholder="e.g. Company sponsor" aria-invalid={errors?.length ? true : undefined} />
          <FieldMessages name="relationship" messages={errors} />
        </Field>
      ) : null}
    </>
  );
}
