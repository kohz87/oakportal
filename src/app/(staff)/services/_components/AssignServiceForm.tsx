"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, Field, SelectInput, TextInput, type SelectOption } from "@/components/ui";
import { assignServiceAction } from "../actions/assign-service-action";
import type { ActionState } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";

export interface AssignServiceFormProps {
  companies: SelectOption[] | null;
  variants: SelectOption[];
  onDone: () => void;
}

// Picks a client and a service variant, then starts the service. Generating its deadlines follows in the same action.
export function AssignServiceForm({ companies, variants, onDone }: AssignServiceFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(assignServiceAction, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  if (variants.length === 0 || companies === null || companies.length === 0) {
    return (
      <div className="work-form">
        <p className="mut">
          {variants.length === 0 ? "There are no services to add yet. Set up your " : "There are no clients to add a service to yet. "}
          {variants.length === 0 ? <Link href="/setup/catalog">service catalogue</Link> : <Link href="/companies/new">Add a company</Link>}
          {variants.length === 0 ? " first (Setup, Services)." : " first."}
        </p>
      </div>
    );
  }
  return (
    <form action={formAction} className="work-form">
      <Field label="Client">
        <CompanyPicker name="companyId" options={companies} required />
      </Field>
      <Field label="Service">
        <SelectInput name="serviceVariantId" options={variants} />
      </Field>
      <Field label="Start date">
        <TextInput name="startDate" type="date" required />
      </Field>
      <Field label="First year of assessment (optional)">
        <TextInput name="engagementStartYearOfAssessment" inputMode="numeric" placeholder="For example 2027" maxLength={4} />
      </Field>
      <FormError state={state} />
      <div className="acts">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>Add service</Button>
      </div>
    </form>
  );
}
