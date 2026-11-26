"use client";

import { useActionState } from "react";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { Button, ButtonLink, type SelectOption } from "@/components/ui";
import {
  type CompanyActionState,
  INITIAL_COMPANY_ACTION_STATE,
} from "../_lib/company-action-state";
import type { CompanyFormDefaults } from "../_lib/company-types";
import { CompanyFormActivityCard } from "./CompanyFormActivityCard";
import { CompanyFormAddressCard } from "./CompanyFormAddressCard";
import { CompanyFormCapitalCard } from "./CompanyFormCapitalCard";
import { CompanyFormComplianceCard } from "./CompanyFormComplianceCard";
import { CompanyFormIdentityCard } from "./CompanyFormIdentityCard";
import { CompanyFormParties } from "./CompanyFormParties";

export interface CompanyFormProps {
  action: (state: CompanyActionState, formData: FormData) => Promise<CompanyActionState>;
  defaults: CompanyFormDefaults;
  ownerOptions: readonly SelectOption[];
  /** Set when editing; the form then posts it as companyId and shows the UEN read-only. */
  companyId?: string;
  cancelHref: string;
  submitLabel: string;
  /** Show the optional officer, shareholder and charge rows (the add-company page only). */
  withParties?: boolean;
}

// The company form for create and edit. After an error the typed values come back in state.values,
// so React's form reset does not lose them.
export function CompanyForm({ action, defaults, ownerOptions, companyId, cancelHref, submitLabel, withParties = false }: CompanyFormProps) {
  const [state, formAction, pending] = useActionState(action, INITIAL_COMPANY_ACTION_STATE);
  const values: CompanyFormDefaults = state.values ? { ...defaults, ...state.values } : defaults;
  const editing = companyId !== undefined;
  return (
    <form action={formAction} className="grid co-form-grid">
      {companyId ? <input type="hidden" name="companyId" value={companyId} /> : null}
      <CompanyFormIdentityCard values={values} errors={state.fieldErrors} editing={editing} />
      <CompanyFormActivityCard values={values} errors={state.fieldErrors} editing={editing} />
      <CompanyFormComplianceCard
        values={values}
        errors={state.fieldErrors}
        editing={editing}
        ownerOptions={ownerOptions}
      />
      <CompanyFormAddressCard values={values} errors={state.fieldErrors} editing={editing} />
      <CompanyFormCapitalCard values={values} errors={state.fieldErrors} editing={editing} />
      {withParties ? <CompanyFormParties key={state.attempt ?? 0} state={state} /> : null}
      {state.error ? (
        <div className="co-full">
          <AuthNotice tone="bad" title={state.error} />
        </div>
      ) : null}
      <div className="acts co-full co-end">
        <ButtonLink href={cancelHref}>Cancel</ButtonLink>
        <Button type="submit" variant="primary" disabled={pending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
