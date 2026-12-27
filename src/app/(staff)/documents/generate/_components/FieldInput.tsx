"use client";

import { useId, type ReactNode } from "react";
import { DateInput } from "@/components/ui/DateInput";
import { Field } from "@/components/ui/Field";
import { SelectInput } from "@/components/ui/SelectInput";
import { TextArea } from "@/components/ui/TextArea";
import { TextInput } from "@/components/ui/TextInput";
import { TimeInput } from "@/components/ui/TimeInput";
import { asksPastOrFutureDay } from "@/lib/time/asks-past-or-future-day";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { YES_NO_CHOICES } from "@/lib/templates/fields/yes-no-choices";
import { formatFieldValue } from "@/lib/templates/fields/format-field-value";
import { EFFECTIVE_DATE_KEY } from "@/lib/templates/agreement/is-signing-words";
import type { AnswerMark } from "../../_live/_lib/answer-mark";
import { EffectiveDateInput } from "./EffectiveDateInput";

export interface FieldInputProps {
  spec: FieldSpec;
  name: string;
  value: string;
  /** Why the value cannot be used yet, shown under the control and set on it as aria-invalid. */
  problem?: string;
  /** Shown in an empty text box. */
  placeholder?: string;
  /** A quiet line under the control ("Only for ZZ Kopi Lane"). */
  hint?: ReactNode;
  /** Marks the box as still to fill in or filled in, beside a document that is being edited. */
  mark?: AnswerMark;
  /** The most characters a text box takes, when it is not the usual 500 (5,000 for a long text). */
  maxLength?: number;
  onChange: (value: string) => void;
}

// One value's control, from its type: a date box, a time box, a number or amount box, a long text box, a dropdown for a
// choice and for yes or no, or a plain text box. An amount is grouped when it leaves the box and shows "S$" before it.
export function FieldInput({ spec, name, value, problem, placeholder, hint, mark, maxLength, onChange }: FieldInputProps) {
  const errorId = useId();
  const invalid = problem ? true : undefined;
  const describedBy = problem ? errorId : undefined;
  const error = problem ? (
    <span id={errorId} className="form-error" role="alert" data-field-error>
      {problem}
    </span>
  ) : null;

  // Yes or no starts unanswered, as any choice does. A value from before the list is shown as it is.
  const listed = spec.type === "boolean" ? YES_NO_CHOICES : spec.choices;
  const choices = value === "" || listed.some((choice) => choice.value === value) ? listed : [...listed, { value, label: value + " (not in the list)" }];

  const control =
    spec.key === EFFECTIVE_DATE_KEY && spec.type === "date" ? (
      <EffectiveDateInput name={name} value={value} invalid={invalid} describedBy={describedBy} onChange={onChange} />
    ) : spec.type === "date" ? (
      <DateInput name={name} value={value} todayShortcut={!asksPastOrFutureDay(spec.label, spec.key)} aria-invalid={invalid} aria-describedby={describedBy} onChange={(event) => onChange(event.target.value)} />
    ) : spec.type === "time" ? (
      <TimeInput name={name} value={value} aria-invalid={invalid} aria-describedby={describedBy} onChange={(event) => onChange(event.target.value)} />
    ) : spec.type === "currency" ? (
      <span className="money-input">
        <span className="money-prefix" aria-hidden="true">
          S$
        </span>
        <TextInput
          name={name}
          inputMode="decimal"
          value={value}
          aria-invalid={invalid} aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          onBlur={() => {
            if (!problem) onChange(formatFieldValue(value.replace(/^S\$/i, "").trim(), "currency").text);
          }}
        />
      </span>
    ) : spec.type === "number" ? (
      <TextInput name={name} inputMode="decimal" value={value} aria-invalid={invalid} aria-describedby={describedBy} onChange={(event) => onChange(event.target.value)} />
    ) : spec.type === "textarea" ? (
      <TextArea
        name={name}
        rows={4}
        value={value}
        maxLength={maxLength ?? 5000}
        placeholder={placeholder}
        aria-invalid={invalid} aria-describedby={describedBy}
        onChange={(event) => onChange(event.target.value)}
      />
    ) : spec.type === "choice" || spec.type === "boolean" ? (
      <SelectInput
        name={name}
        value={value}
        aria-invalid={invalid} aria-describedby={describedBy}
        options={[{ value: "", label: "Choose…" }, ...choices]}
        onChange={(event) => onChange(event.target.value)}
      />
    ) : (
      <TextInput name={name} value={value} maxLength={maxLength ?? 500} aria-invalid={invalid} aria-describedby={describedBy} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    );

  return (
    <Field label={spec.label} className={mark && "mark-" + mark}>
      {control}
      {hint ? <span className="foot-note">{hint}</span> : null}
      {error}
    </Field>
  );
}
