import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { AuthCard } from "@/components/auth/AuthCard";
import { PreviewFreeze } from "@/components/public/PreviewFreeze";
import { findActiveStops } from "@/server/forms/public/pages/find-active-stops";
import { ruleAffectedKeys } from "@/server/forms/rules/rule-affected-keys";
import { ruleFieldOf } from "@/server/forms/rules/rule-field-of";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import type { PublicFormPageForm } from "../_lib/form-page-state";
import { PublicFormActions } from "./PublicFormActions";
import { publicFormBrandOf } from "./public-form-brand-of";
import { PublicFormCell } from "./PublicFormCell";
import { PublicFormFieldRow } from "./PublicFormFieldRow";
import { PublicFormGroups } from "./PublicFormGroups";
import { PublicFormNotice } from "./PublicFormNotice";
import { PublicFormRestart } from "./PublicFormRestart";
import { PublicFormProgress } from "./PublicFormProgress";
import { PublicFormResumeLink } from "./PublicFormResumeLink";
import { PublicFormRepeat } from "./PublicFormRepeat";
import { PublicFormReview } from "./PublicFormReview";
import { PublicFormRules } from "./PublicFormRules";
import { dynamicDropdowns } from "./dynamic-dropdowns";
import { firstWrongKey } from "@/server/forms/public/first-wrong-key";
import { groupPublicFields } from "@/server/forms/public/group-public-fields";

export interface PublicFormViewProps {
  form: PublicFormPageForm;
  /** Staff preview: the fields and buttons are switched off. */
  preview?: boolean;
}

// The form a respondent fills in. One plain <form>: the buttons choose the route (save, upload one file, Continue or Back
// on a paged form, or submit). A paged form shows one page, or its review step; the page's questions are posted as its scope.
export function PublicFormView({ form, preview = false }: PublicFormViewProps) {
  const base = "/f/" + encodeURIComponent(form.publicId);
  const submitUrl = base + "/submit";
  const saveUrl = base + "/save-draft";
  const stepUrl = base + "/step";
  const uploadUrl = base + "/upload";
  const entriesUrl = base + "/entries";
  const paging = form.paging ?? null;
  const review = paging?.mode === "review" && form.reviewSections;
  // Enter presses the form's own action, which is the main button's: Continue on a page that has a next page, else Submit.
  const formAction = paging && paging.primary !== "submit" ? stepUrl : submitUrl;
  // A repeating section is one item: it is drawn as its entries where its start marker stands (inside the card, as Oakcloud did).
  const items = groupPublicFields(form.fields);
  const sectionAt = new Map(items.flatMap((item) => (item.kind === "section" ? [[item.section.start.key, item.section] as const] : [])));
  const drawn = items.map((item) => (item.kind === "section" ? item.section.start : item.field));
  const firstWrong = firstWrongKey(items, form.fieldErrors);
  const today = singaporeDayKey(new Date());
  const affected = preview ? new Set<string>() : ruleAffectedKeys(form.fields);
  const renderField = (field: PublicFormField) => {
    if (field.type === "HIDDEN") return null;
    const section = sectionAt.get(field.key);
    if (section) {
      const repeat = (
        <PublicFormRepeat
          key={section.start.id}
          section={section}
          answers={form.answers}
          fieldErrors={form.fieldErrors}
          idState={form.entryIdState ?? {}}
          idStamp={form.entryIdStamps?.[section.start.key] ?? ""}
          entriesUrl={entriesUrl}
          uploadUrl={uploadUrl}
          today={today}
          hasDraft={form.draftToken !== null}
          preview={preview}
          ruleKeys={affected}
          focusKey={firstWrong}
        />
      );
      return affected.has(section.start.key) ? (
        <fieldset key={section.start.id} role="none" className="pub-rule" data-rule-key={section.start.key}>
          {repeat}
        </fieldset>
      ) : (
        repeat
      );
    }
    const warnings = [
      preview && field.conditionUnsupported ? "Staff note: this question has a show or hide rule that Oakportal cannot check." : null,
      preview && field.helpTextHidden ? "Staff note: this question has help text that is hidden because its tooltip is switched off." : null,
    ].filter((line): line is string => line !== null);
    // The cell carries the question's width and the rule wrapper the rules hide and switch off.
    return (
      <PublicFormCell key={field.id} field={field} rule={affected.has(field.key)}>
        <PublicFormFieldRow
          field={field}
          value={form.answers[field.key]}
          uploads={form.storedFiles.filter((file) => file.fieldKey === field.key)}
          answers={form.answers}
          today={today}
          uploadUrl={uploadUrl}
          hasStoredId={form.storedIdKeys.includes(field.key)}
          hasDraft={form.draftToken !== null}
          error={form.fieldErrors[field.key] ?? null}
          focusFirst={field.key === firstWrong}
          note={preview && field.ruleSummary ? "Staff note: " + field.ruleSummary : null}
          warning={warnings.length > 0 ? warnings.join(" ") : null}
          preview={preview}
        />
      </PublicFormCell>
    );
  };
  const rows = <PublicFormGroups fields={drawn} renderField={renderField} />;
  const stopKeys = findActiveStops(form.fields, new Set()).map((field) => field.key);
  const body = (
    <>
      {/* A one-pixel image counts the view once per browser session; the server sets the cookie. Not in the staff preview. */}
      {preview ? null : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={base + "/seen"} alt="" width={1} height={1} aria-hidden="true" className="pub-seen" />
      )}
      {form.notice ? <PublicFormNotice code={form.notice} /> : null}
      {form.restartHref ? <PublicFormRestart href={form.restartHref} /> : null}
      {form.resumeUrl && form.draftToken ? (
        <PublicFormResumeLink url={form.resumeUrl} expiresText={form.resumeExpiresText} emailAction={base + "/email-draft"} draftToken={form.draftToken} pageKey={paging?.mode === "page" ? paging.pageKey : null} />
      ) : null}
      {paging ? <PublicFormProgress position={paging.position} total={paging.total} title={review ? null : paging.title} /> : null}
      <form method="post" encType="multipart/form-data" action={formAction} className="pub-form">
        {/* The first submit button in the form is the one Enter presses; this keeps Enter from triggering an upload. */}
        <button type="submit" tabIndex={-1} aria-hidden="true" hidden />
        {form.draftToken ? <input type="hidden" name="draft" value={form.draftToken} /> : null}
        <input type="hidden" name="submitToken" value={form.submitToken} />
        {form.linkToken ? <input type="hidden" name="link" value={form.linkToken} /> : null}
        {paging?.mode === "page" ? (
          <>
            <input type="hidden" name="scope" value="page" />
            <input type="hidden" name="page" value={paging.pageKey ?? ""} />
            <input type="hidden" name="pageKeys" value={paging.pageKeys.join(",")} />
          </>
        ) : null}
        {review ? <input type="hidden" name="scope" value="review" /> : null}
        {review ? (
          <PublicFormReview title={paging.reviewTitle} intro={paging.reviewIntro} sections={form.reviewSections ?? []} backHref={paging.backHref} />
        ) : preview ? (
          <div className="pub-cells">{rows}</div>
        ) : (
          <PublicFormRules
            fields={paging?.ruleFields ?? form.fields.map(ruleFieldOf)}
            keptKeys={[...form.storedIdKeys, ...form.storedFiles.map((file) => file.fieldKey)]}
            known={{
              ...paging?.known,
              ...Object.fromEntries(form.fields.filter((field) => field.type === "HIDDEN" && typeof form.answers[field.key] === "string").map((field) => [field.key, form.answers[field.key]])),
            }}
            stopKeys={stopKeys}
            sections={items.flatMap((item) => (item.kind === "section" ? [{ startKey: item.section.start.key, fields: item.section.fields.map(({ key, type, inputType, condition }) => ({ key, type, inputType, condition })) }] : []))}
            dropdowns={dynamicDropdowns(form.fields)}
          >
            {rows}
          </PublicFormRules>
        )}
        <PublicFormActions submitUrl={submitUrl} saveUrl={saveUrl} stepUrl={stepUrl} canSave={form.canSave} submitLabel={form.submitLabel} formKey={form.publicId} paging={paging} />
      </form>
    </>
  );
  // The firm's own logo replaces the Oakportal mark; a form that hides the logo shows no mark at all.
  const frame = form.frame;
  const brand = publicFormBrandOf(frame, form.publicId);
  return (
    <AuthCard title={form.title} subtitle={form.description ?? undefined} size="form" brand={preview ? (frame?.logo === "none" ? null : undefined) : brand}>
      {preview ? <PreviewFreeze>{body}</PreviewFreeze> : body}
    </AuthCard>
  );
}
