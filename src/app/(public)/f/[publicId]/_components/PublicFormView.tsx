import { AuthCard } from "@/components/auth/AuthCard";
import type { PublicFormPageForm } from "../_lib/form-page-state";
import { PublicFormActions } from "./PublicFormActions";
import { PublicFormFieldRow } from "./PublicFormFieldRow";
import { PublicFormNotice } from "./PublicFormNotice";
import { PublicFormResumeLink } from "./PublicFormResumeLink";

export interface PublicFormViewProps {
  form: PublicFormPageForm;
}

// The form a respondent fills in. One plain <form>: the buttons choose the route (save, upload one file, or submit).
export function PublicFormView({ form }: PublicFormViewProps) {
  const base = "/f/" + encodeURIComponent(form.publicId);
  const submitUrl = base + "/submit";
  const saveUrl = base + "/save-draft";
  const uploadUrl = base + "/upload";
  const storedByKey = new Map(form.storedFiles.map((file) => [file.fieldKey, file.name]));
  return (
    <AuthCard title={form.title} subtitle={form.description ?? undefined}>
      {form.notice ? <PublicFormNotice code={form.notice} /> : null}
      {form.resumeUrl ? <PublicFormResumeLink url={form.resumeUrl} /> : null}
      <form method="post" encType="multipart/form-data" action={submitUrl} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* The first submit button in the form is the one Enter presses; this keeps Enter from triggering an upload. */}
        <button type="submit" tabIndex={-1} aria-hidden="true" style={{ display: "none" }} />
        {form.draftToken ? <input type="hidden" name="draft" value={form.draftToken} /> : null}
        {form.linkToken ? <input type="hidden" name="link" value={form.linkToken} /> : null}
        {form.fields.map((field) => (
          <PublicFormFieldRow
            key={field.id}
            field={field}
            value={form.answers[field.key]}
            storedName={storedByKey.get(field.key) ?? null}
            uploadUrl={uploadUrl}
          />
        ))}
        <PublicFormActions submitUrl={submitUrl} saveUrl={saveUrl} canSave={form.canSave} />
      </form>
    </AuthCard>
  );
}
