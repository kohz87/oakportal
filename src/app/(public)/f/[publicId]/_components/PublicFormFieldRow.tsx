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
import { Fragment, type ReactNode } from "react";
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
  // A stored ID number leaves the box blank on purpose, so the box is not browser-required (the star and data-pub-need stay).
  const choice = field.type === "SINGLE_CHOICE" || field.type === "MULTIPLE_CHOICE";
  const labelText = field.hideLabel || !field.label ? null : (
    <>
      {field.label}
      {field.isRequired || field.requiredMark ? <span aria-hidden="true"> *</span> : null}
    </>
  );
  const rowClass = publicChoiceRowClass(field);
  // A head (label, hint, ID note) and a body (control, message): from 640px wide the rows of a line share both, so the controls start at
  // the same height whatever a label line holds. A choice list beside its label (pub-row-inline) has its own grid and stays flat.
  const part = (name: "head" | "body", children: ReactNode) => (rowClass.includes("inline") ? <Fragment>{children}</Fragment> : <div className={"pub-" + name}>{children}</div>);
  return (
    <div
      className={rowClass}
      data-pub-row={field.key}
      data-pub-type={field.type}
      data-pub-need={(field.isRequired || field.requiredMark) && !field.isReadOnly ? "1" : undefined}
      data-pub-min={choice && field.type === "MULTIPLE_CHOICE" && field.choice?.minSelected ? field.choice.minSelected : undefined}
      data-pub-label={field.label?.trim() || undefined}
      data-pub-feeds={field.type === "DROPDOWN" && field.validation?.optionsFromRepeatFieldKey ? "1" : undefined}
      data-pub-kept={showIdNote ? "1" : uploads.length > 0 ? "1" : undefined}
      role={choice ? (field.type === "SINGLE_CHOICE" ? "radiogroup" : "group") : undefined}
      aria-labelledby={choice && labelText ? id + "-label" : undefined}
      {...(choice ? { "aria-invalid": aria["aria-invalid"], "aria-describedby": aria["aria-describedby"], "aria-label": aria["aria-label"] } : {})}
    >
      {part(
        "head",
        <>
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
        </>,
      )}
      {part(
        "body",
        <>
          <PublicFormControl field={showIdNote ? { ...field, isRequired: false } : field} value={value} uploads={uploads} uploadUrl={uploadUrl} id={id} aria={aria} answers={answers} today={today} hasDraft={hasDraft} preview={preview} />
          {/* The one message line of the question: the server's, or the one the page fills in when Continue finds the question wrong. */}
          <p id={id + "-error"} role={error ? "alert" : undefined} className="foot-note pub-missing" data-pub-message="" hidden={!error}>
            {error}
          </p>
          {note ? <p className="foot-note">{note}</p> : null}
          <FieldWarning>{warning}</FieldWarning>
        </>,
      )}
    </div>
  );
}
