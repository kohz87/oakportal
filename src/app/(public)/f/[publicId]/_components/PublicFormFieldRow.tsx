import { FieldWarning } from "@/components/ui";
import type { DraftUpload } from "@/server/forms/public/load-draft-uploads";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { isStaticField } from "@/server/forms/public/static-field-types";
import { publicChoiceRowClass } from "@/server/forms/public/public-choice-row-class";
import { PublicFormControl } from "./PublicFormControl";
import { publicFieldAria } from "./public-field-aria";
import { publicFieldId } from "./public-field-id";
import { PublicFormHint } from "./PublicFormHint";
import { PublicFormStaticBlock } from "./PublicFormStaticBlock";
import { PublicFormStopBlock } from "./PublicFormStopBlock";
import { findActiveStops } from "@/server/forms/public/pages/find-active-stops";
import { PublicFormTip } from "./PublicFormTip";

export interface PublicFormFieldRowProps {
  field: PublicFormField;
  value: unknown;
  /** The files the draft keeps for this question. */
  uploads?: DraftUpload[];
  /** What is answered so far and today (Singapore): a date box's bounds can depend on another date. */
  answers?: Record<string, unknown>;
  today?: string;
  uploadUrl: string;
  /** True when the draft really holds an ID number for this question. */
  hasStoredId?: boolean;
  /** True when the page was opened from a saved draft: a choice not in it stays unticked, whatever its start pick says. */
  hasDraft?: boolean;
  /** The plain line saying what is wrong with this answer, when the last submit failed on it. */
  error?: string | null;
  /** True for the first wrong question: it takes focus when the page opens. */
  focusFirst?: boolean;
  /** A warning for staff shown under the question (the staff preview only). */
  warning?: string | null;
  /** The question's show or hide rule in plain words (the staff preview only). */
  note?: string | null;
  /** The staff preview: an info block with a refused address says so. */
  preview?: boolean;
}

// One question: its label and help text, then the control for its type.
export function PublicFormFieldRow({ field, value, uploads = [], answers, today, uploadUrl, hasStoredId = false, hasDraft = false, error = null, focusFirst = false, warning = null, note = null, preview = false }: PublicFormFieldRowProps) {
  if (field.type === "HIDDEN") return null;
  if (isStaticField(field.type)) {
    return (
      <>
        {/* An info block that stops progress is shown in its own frame, with a note that the person cannot go on. */}
        {findActiveStops([field], new Set()).length > 0 ? (
          <PublicFormStopBlock>
            <PublicFormStaticBlock field={field} preview={preview} />
          </PublicFormStopBlock>
        ) : (
          <PublicFormStaticBlock field={field} preview={preview} />
        )}
        {note ? <p className="foot-note">{note}</p> : null}
        <FieldWarning>{warning}</FieldWarning>
      </>
    );
  }
  const id = publicFieldId(field.key);
  const showIdNote = hasStoredId && field.isIdNumber;
  // A question whose label is hidden or empty still needs a name: the label text, else its key in words.
  const nameWhenHidden = field.hideLabel || !field.label ? ((field.label ?? "").trim() || field.key.replace(/[_-]+/g, " ").trim() || "Answer") : null;
  const aria = publicFieldAria(id, { error, focus: focusFirst, hint: Boolean(field.hint), tip: Boolean(field.tooltip), note: showIdNote, name: nameWhenHidden });
  const choice = field.type === "SINGLE_CHOICE" || field.type === "MULTIPLE_CHOICE";
  const labelText = field.hideLabel || !field.label ? null : (
    <>
      {field.label}
      {field.isRequired || field.requiredMark ? <span aria-hidden="true"> *</span> : null}
    </>
  );
  return (
    <div
      className={publicChoiceRowClass(field)}
      role={choice ? (field.type === "SINGLE_CHOICE" ? "radiogroup" : "group") : undefined}
      aria-labelledby={choice && labelText ? id + "-label" : undefined}
      {...(choice ? { "aria-invalid": aria["aria-invalid"], "aria-describedby": aria["aria-describedby"], "aria-label": aria["aria-label"] } : {})}
    >
      {labelText || field.tooltip ? (
        <div className="pub-label-line">
          {labelText ? (
            choice ? (
              <span id={id + "-label"} className="field pub-label">
                {labelText}
              </span>
            ) : (
              <label htmlFor={id} className="field pub-label">
                {labelText}
              </label>
            )
          ) : null}
          {field.tooltip ? <PublicFormTip id={id} label={field.label?.trim() || "this question"} tip={field.tooltip} /> : null}
        </div>
      ) : null}
      {field.hint ? <PublicFormHint id={id + "-hint"} content={field.hint} /> : null}
      {showIdNote ? (
        <p id={id + "-note"} className="foot-note">For your safety the page never shows an ID number back. A saved draft keeps the one you gave: leave this blank to keep it, or type it again to replace it.</p>
      ) : null}
      <PublicFormControl field={field} value={value} uploads={uploads} uploadUrl={uploadUrl} id={id} aria={aria} answers={answers} today={today} hasDraft={hasDraft} />
      {error ? (
        <p id={id + "-error"} role="alert" className="foot-note">
          {error}
        </p>
      ) : null}
      {note ? <p className="foot-note">{note}</p> : null}
      <FieldWarning>{warning}</FieldWarning>
    </div>
  );
}
