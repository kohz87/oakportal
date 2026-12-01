"use client";

import Link from "next/link";
import { useEffect } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, DateInput, Field, SelectInput, type SelectOption, TextInput } from "@/components/ui";
import { assignServiceAction } from "../actions/assign-service-action";
import type { ActionState } from "../../_shared/action-result";
import { FieldMessages } from "../../_shared/FieldMessages";
import { FormSummary } from "../../_shared/FormSummary";
import { useKeptForm } from "../../_shared/use-kept-form";
import type { FixedCompany } from "../../_shared/fixed-company";
import { FixedCompanyField } from "../../_shared/FixedCompanyField";

const SHOWN_KEYS = ["companyId", "serviceVariantId", "startDate", "engagementStartYearOfAssessment"];

export interface AssignServiceFormProps {
  companies: SelectOption[] | null;
  variants: SelectOption[];
  fixedCompany?: FixedCompany;
  onDone: () => void;
}

// Picks a client and a service variant, then starts the service. Generating its deadlines follows in the same action.
export function AssignServiceForm({ companies, variants, fixedCompany, onDone }: AssignServiceFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(assignServiceAction, null, "Service added");
  const errors = state && !state.ok ? state.fieldErrors : {};
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  if (variants.length === 0 || (!fixedCompany && (companies === null || companies.length === 0))) {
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
    <form {...formProps} className="work-form">
      <FormSummary state={state} shownKeys={fixedCompany ? SHOWN_KEYS.filter((key) => key !== "companyId") : SHOWN_KEYS} />
      {fixedCompany ? (
        <FixedCompanyField company={fixedCompany} label="Client" />
      ) : (
        <Field label="Client">
          <CompanyPicker name="companyId" options={companies ?? []} required />
          <FieldMessages name="companyId" messages={errors.companyId} />
        </Field>
      )}
      <Field label="Service">
        <SelectInput name="serviceVariantId" options={variants} />
        <FieldMessages name="serviceVariantId" messages={errors.serviceVariantId} />
      </Field>
      <Field label="Start date">
        <DateInput name="startDate" required />
        <FieldMessages name="startDate" messages={errors.startDate} />
      </Field>
      <Field label="First year of assessment (optional)">
        <TextInput name="engagementStartYearOfAssessment" inputMode="numeric" placeholder="For example 2027" maxLength={4} />
        <FieldMessages name="engagementStartYearOfAssessment" messages={errors.engagementStartYearOfAssessment} />
      </Field>
      <div className="acts">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>Add service</Button>
      </div>
    </form>
  );
}
