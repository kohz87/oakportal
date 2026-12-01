"use client";

import { useState } from "react";
import { formSummaryTop } from "@/app/(staff)/_shared/form-summary-top";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { Button, ButtonLink, MoreMenu, UnsavedChangesGuard, useDirtyForm, type SelectOption } from "@/components/ui";
import {
  type CompanyActionState,
  INITIAL_COMPANY_ACTION_STATE,
} from "../_lib/company-action-state";
import type { CompanyFormDefaults } from "../_lib/company-types";
import { companyFormShownKeys } from "../_lib/company-form-shown-keys";
import { partyRowCount } from "../_lib/party-row-count";
import { CompanyFormAddressCard } from "./CompanyFormAddressCard";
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

// The company form for create and edit. It submits through useKeptForm, so after an error nothing the person typed is
// cleared (the financial year end included) and the summary sits at the top. The typed values also come back in state.values.
export function CompanyForm({ action, defaults, ownerOptions, companyId, cancelHref, submitLabel, withParties = false }: CompanyFormProps) {
  const { state, blocked, formProps } = useKeptForm(action, INITIAL_COMPANY_ACTION_STATE);
  const dirty = useDirtyForm(formProps.ref);
  const values: CompanyFormDefaults = state.values ? { ...defaults, ...state.values } : defaults;
  const editing = companyId !== undefined;
  // The optional parties and the issued shares sit behind the More menu; they open by themselves when a row was typed
  // or the shares need fixing, so a returned error is never hidden.
  const [moreChosen, setMoreChosen] = useState(false);
  const partyValues = ["officers", "shareholders", "charges"].some((kind) => partyRowCount(state.values, kind as "officers") > 0);
  const more = withParties && (moreChosen || partyValues || Boolean(state.fieldErrors?.["paidUpCapital.numberOfShares"]));
  // The summary: the count (or a message no field shows), without repeating what a field already says beside its input.
  const summary = formSummaryTop(state, companyFormShownKeys(state.fieldErrors, more)).join(" ");
  const buttons = (
    <div className="acts end co-full">
      {withParties ? (
        <MoreMenu label="More options for the new company">
          {(close) => (
            <button type="button" onClick={() => { setMoreChosen(!more); close(); }}>
              {more ? "Hide issued shares, officers, shareholders and charges" : "Add issued shares, officers, shareholders and charges"}
            </button>
          )}
        </MoreMenu>
      ) : null}
      <ButtonLink href={cancelHref}>Cancel</ButtonLink>
      <Button type="submit" variant="primary" disabled={blocked}>
        {submitLabel}
      </Button>
    </div>
  );
  return (
    <form {...formProps} className="grid co-form-grid">
      <UnsavedChangesGuard dirty={dirty} />
      {summary ? (
        <div className="co-full" tabIndex={-1} data-form-summary="">
          <AuthNotice tone="bad" title={summary} />
        </div>
      ) : null}
      {companyId ? <input type="hidden" name="companyId" value={companyId} /> : null}
      <CompanyFormIdentityCard values={values} errors={state.fieldErrors} editing={editing} />
      <CompanyFormAddressCard values={values} errors={state.fieldErrors} editing={editing} />
      <CompanyFormComplianceCard
        values={values}
        errors={state.fieldErrors}
        editing={editing}
        ownerOptions={ownerOptions}
        actions={buttons}
        showShares={!withParties || more}
        originalFye={editing ? defaults.fye : undefined}
      />
      {more ? <CompanyFormParties key={state.attempt ?? 0} state={state} /> : null}
    </form>
  );
}
