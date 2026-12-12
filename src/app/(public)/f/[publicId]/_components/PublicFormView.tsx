import { AuthCard } from "@/components/auth/AuthCard";
import { PreviewFreeze } from "@/components/public/PreviewFreeze";
import type { PublicFormPageForm } from "../_lib/form-page-state";
import { PublicFormActions } from "./PublicFormActions";
import { PublicFormFieldRow } from "./PublicFormFieldRow";
import { PublicFormNotice } from "./PublicFormNotice";
import { PublicFormResumeLink } from "./PublicFormResumeLink";
import { PublicFormRules } from "./PublicFormRules";
import { ruleAffectedKeys } from "@/server/forms/rules/rule-affected-keys";

export interface PublicFormViewProps {
  form: PublicFormPageForm;
  /** Staff preview: the fields and buttons are switched off. */
  preview?: boolean;
}

// The form a respondent fills in. One plain <form>: the buttons choose the route (save, upload one file, or submit).
export function PublicFormView({ form, preview = false }: PublicFormViewProps) {
  const base = "/f/" + encodeURIComponent(form.publicId);
  const submitUrl = base + "/submit";
  const saveUrl = base + "/save-draft";
  const uploadUrl = base + "/upload";
  const firstWrong = form.fields.find((field) => form.fieldErrors[field.key])?.key ?? null;
  const storedByKey = new Map(form.storedFiles.map((file) => [file.fieldKey, file.name]));
  const affected = preview ? new Set<string>() : ruleAffectedKeys(form.fields);
  const rows = form.fields.map((field) => {
    const row = (
      <PublicFormFieldRow
        key={field.id}
        field={field}
        value={form.answers[field.key]}
        storedName={storedByKey.get(field.key) ?? null}
        uploadUrl={uploadUrl}
        hasStoredId={form.storedIdKeys.includes(field.key)}
        error={form.fieldErrors[field.key] ?? null}
        focusFirst={field.key === firstWrong}
        note={preview && field.ruleSummary ? "Staff note: " + field.ruleSummary : null}
        warning={preview && field.conditionUnsupported ? "Staff note: this question has a show or hide rule that Oakportal cannot check." : null}
      />
    );
    // The wrapper is what the rules hide and switch off.
    return affected.has(field.key) ? (
      <fieldset key={field.id} role="none" className="pub-rule" data-rule-key={field.key}>
        {row}
      </fieldset>
    ) : (
      row
    );
  });
  const body = (
    <>
      {/* A one-pixel image counts the view once per browser session; the server sets the cookie. Not in the staff preview. */}
      {preview ? null : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={base + "/seen"} alt="" width={1} height={1} aria-hidden="true" className="pub-seen" />
      )}
      {form.notice ? <PublicFormNotice code={form.notice} /> : null}
      {form.resumeUrl ? <PublicFormResumeLink url={form.resumeUrl} /> : null}
      <form method="post" encType="multipart/form-data" action={submitUrl} className="pub-form">
        {/* The first submit button in the form is the one Enter presses; this keeps Enter from triggering an upload. */}
        <button type="submit" tabIndex={-1} aria-hidden="true" hidden />
        {form.draftToken ? <input type="hidden" name="draft" value={form.draftToken} /> : null}
        <input type="hidden" name="submitToken" value={form.submitToken} />
        {form.linkToken ? <input type="hidden" name="link" value={form.linkToken} /> : null}
        {preview ? (
          rows
        ) : (
          <PublicFormRules
            fields={form.fields.map(({ key, type, inputType, condition }) => ({ key, type, inputType, condition }))}
            keptKeys={[...form.storedIdKeys, ...form.storedFiles.map((file) => file.fieldKey)]}
          >
            {rows}
          </PublicFormRules>
        )}
        <PublicFormActions submitUrl={submitUrl} saveUrl={saveUrl} canSave={form.canSave} formKey={form.publicId} />
      </form>
    </>
  );
  return (
    <AuthCard title={form.title} subtitle={form.description ?? undefined}>
      {preview ? <PreviewFreeze>{body}</PreviewFreeze> : body}
    </AuthCard>
  );
}
