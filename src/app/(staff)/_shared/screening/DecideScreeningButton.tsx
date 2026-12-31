"use client";

import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Field, SelectInput, TextArea } from "@/components/ui";
import { decideCompanyScreeningAction } from "@/app/(staff)/companies/[id]/actions/decide-company-screening-action";
import { decideContactScreeningAction } from "@/app/(staff)/contacts/actions/decide-contact-screening-action";
import { ScreeningDialogForm } from "./ScreeningDialogForm";

const DECISIONS = [{ value: "", label: "Choose one" }, { value: "RULED_OUT", label: "Somebody else: rule it out" }, { value: "CONFIRMED", label: "This is them: confirm the match" }];

export interface DecideScreeningButtonProps {
  /** The result of a contact, or the check of the company itself. */
  of: { screeningId: string } | { checkId: string };
}

// "Decide" on a possible match, once somebody has looked at it in Sentroweb.
export function DecideScreeningButton({ of }: DecideScreeningButtonProps) {
  const [[name, id]] = Object.entries(of) as [[string, string]];
  return (
    <ScreeningDialogForm label="Decide" saved="Decision saved" submit="Save decision" action={name === "checkId" ? decideCompanyScreeningAction : decideContactScreeningAction} shownKeys={["decision", "note"]}>
      {(errors) => (
        <>
          <input type="hidden" name={name} value={id} />
          <p className="foot-note">Log in to Sentroweb and look at the match first. The decision is kept in the audit history and can’t be changed.</p>
          <Field label="What you found">
            <SelectInput name="decision" defaultValue="" options={DECISIONS} required />
            <FieldMessages name="decision" messages={errors.decision} />
          </Field>
          <Field label="How you decided">
            <TextArea name="note" rows={3} maxLength={1000} required />
            <FieldMessages name="note" messages={errors.note} />
          </Field>
        </>
      )}
    </ScreeningDialogForm>
  );
}
