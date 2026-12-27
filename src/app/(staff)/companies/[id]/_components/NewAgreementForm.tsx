"use client";

import { Button, DateInput, Field, SelectInput, TextInput } from "@/components/ui";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormSummary } from "@/app/(staff)/_shared/FormSummary";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { wordTemplateNeedsText } from "@/lib/templates/oak-doc/word-template-needs-text";
import { wordFileHint } from "@/lib/templates/word-file-hint";
import { wordTemplateOptionLabel } from "@/lib/templates/word-template-option-label";
import type { AgreementFormOptions } from "@/server/agreements/list-agreement-form-options";
import { createAgreementAction } from "../actions/create-agreement-action";
import { AgreementPeopleGroup } from "./AgreementPeopleGroup";
import { CheckGroup } from "./CheckGroup";
import { NoOfficersNotice } from "./NoOfficersNotice";

const SHOWN_KEYS = ["templateId", "agreementDate", "effectiveDate", "termMonths", "items", "representativeOfficerIds", "signerOfficerIds"];

const ALL_WORD_TEMPLATES = "No templates can be used yet: the Word files for all templates haven't been imported yet.";

export interface NewAgreementFormProps {
  companyId: string;
  options: AgreementFormOptions;
  /** The batch of documents it is started for (batchBackHref), which the agreement page then leads back to. */
  back?: string | null;
  /** Closes the dialog; the Cancel button shows only when this is given. */
  onCancel?: () => void;
}

// Starts a draft agreement. On success the server opens the agreement page, where fees and field values are completed.
export function NewAgreementForm({ companyId, options, back = null, onCancel }: NewAgreementFormProps) {
  const { state, pending, blocked, formProps } = useKeptForm<ActionState>(createAgreementAction, null);
  const errors = state && !state.ok ? state.fieldErrors : {};
  const bad = (key: string) => (errors[key] ? true : undefined);
  const templates = options.templates.map((t) => ({
    value: t.id,
    label: wordTemplateOptionLabel(t.name, Boolean(t.wordFileMissing || t.wordNeeds?.length || t.wordTemplate), t.wordFileMissing ? wordFileHint(t.wordFileState ?? null) : t.wordNeeds?.length ? wordTemplateNeedsText(t.wordNeeds) : undefined),
    disabled: t.wordFileMissing || (t.wordNeeds?.length ?? 0) > 0,
  }));
  const usable = options.templates.filter((t) => !t.wordFileMissing && !t.wordNeeds?.length).length;
  // Without an officer, and without the contacts to choose from, there is nobody to sign: say so up front, with a way to add one, rather than after the form is filled in.
  if (options.officers.length === 0 && !options.canPickContacts) return <NoOfficersNotice companyId={companyId} canAddOfficer={options.canAddOfficer !== false} onCancel={onCancel} />;
  const allWord = options.templates.length > 0 && usable === 0;
  return (
    <form {...formProps} className="co-form">
      <FormSummary state={state} shownKeys={SHOWN_KEYS} />
      <input type="hidden" name="companyId" value={companyId} />
      {back ? <input type="hidden" name="back" value={back} /> : null}
      <Field label="Engagement letter template">
        <SelectInput name="templateId" defaultValue={options.defaultTemplateId ?? undefined} options={templates.length ? templates : [{ value: "", label: "No engagement-letter templates yet. Mark one in Setup › Templates." }]} aria-invalid={bad("templateId")} />
        <FieldMessages name="templateId" messages={errors.templateId} />
        {allWord ? <span className="foot-note">{ALL_WORD_TEMPLATES}</span> : null}
      </Field>
      <Field label="Agreement date">
        <DateInput name="agreementDate" required aria-invalid={bad("agreementDate")} />
        <FieldMessages name="agreementDate" messages={errors.agreementDate} />
      </Field>
      <Field label="Effective date (blank: on signing)">
        <DateInput name="effectiveDate" aria-invalid={bad("effectiveDate")} />
        <FieldMessages name="effectiveDate" messages={errors.effectiveDate} />
      </Field>
      <Field label="Term in months">
        <TextInput name="termMonths" type="number" min={1} max={120} step={1} defaultValue={12} aria-invalid={bad("termMonths")} />
        <FieldMessages name="termMonths" messages={errors.termMonths} />
      </Field>
      <CheckGroup
        name="serviceVariantIds"
        legend="Services"
        options={options.variants.map((v) => ({ value: v.id, label: v.label }))}
        emptyText="No services with a scope of work yet. Add one in the catalog."
        errors={errors.items}
        errorKey="items"
      />
      <CheckGroup
        name="relatedCompanyIds"
        legend="Related companies covered too (optional)"
        options={options.relatedCompanies.map((c) => ({ value: c.id, label: c.name }))}
        emptyText="No other companies."
        noMatchText="No company matches."
        searchable
      />
      <AgreementPeopleGroup name="representativeOfficerIds" legend="Authorised representatives" officers={options.officers} canPickContacts={options.canPickContacts} errors={errors.representativeOfficerIds} />
      <AgreementPeopleGroup name="signerOfficerIds" legend="Signers" officers={options.officers} canPickContacts={options.canPickContacts} errors={errors.signerOfficerIds} />
      <p className="foot-note">Fees and field values are completed on the agreement page before it is sent.</p>
      <div className="acts end">
        {onCancel ? <Button onClick={onCancel}>Cancel</Button> : null}
        <Button type="submit" variant="primary" disabled={blocked || usable === 0}>
          {pending ? "Creating…" : "Create draft"}
        </Button>
      </div>
    </form>
  );
}
