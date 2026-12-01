"use client";

import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { parseDateInput } from "@/lib/time/parse-date-input";
import { useFieldLabelId } from "./use-field-label-id";
import { cx } from "./cx";
import { dateInputMessage } from "./date-input-message";
import { dateInputLeave } from "./date-input-leave";
import { dateInputSync } from "./date-input-sync";
import { dateInputText } from "./date-input-text";
import { dateInputTyping } from "./date-input-typing";
import { dateInputWire } from "./date-input-wire";
import { Icon } from "./Icon";

export interface DateInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "defaultValue" | "onChange" | "min" | "max" | "name"> {
  /** The form field that carries the date, always as "YYYY-MM-DD" (or the unreadable text, so the server can refuse it). */
  name?: string;
  /** "YYYY-MM-DD". Give value to control the box, or defaultValue to leave it uncontrolled. */
  value?: string;
  defaultValue?: string;
  /** Called with the date as "YYYY-MM-DD" ("" when cleared), the same shape a browser date box gives: event.target.value. */
  onChange?: (event: { target: { value: string } }) => void;
  /** Earliest and latest day, as "YYYY-MM-DD". */
  min?: string;
  max?: string;
  /** A reason the date cannot be used (for example, a range that runs backwards). Holds the form back without showing a second message. */
  invalidMessage?: string | null;
}

// The app's date box: a text box that shows and accepts "1 Dec 2026" and day-first "01/12/2026" (never month first), with a
// calendar button for the mouse. The form receives "YYYY-MM-DD" under name, so the server is unchanged. Text that is not a
// date is sent as typed, so the server refuses it with a message instead of saving a blank. Use it for every date field.
export function DateInput({ name, value, defaultValue, onChange, min, max, invalidMessage, required, readOnly, disabled, className, placeholder = "e.g. 1 Dec 2026", ...rest }: DateInputProps) {
  const initial = dateInputText(value ?? defaultValue ?? "");
  const [text, setText] = useState(initial);
  const [shown, setShown] = useState(false);
  const textRef = useRef(text);
  const inputRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);
  textRef.current = text;
  const day = parseDateInput(text);
  const message = dateInputMessage(text, min, max);
  const wire = dateInputWire(text);
  const labelId = useFieldLabelId();

  useEffect(() => {
    const next = value === undefined ? null : dateInputSync(value, textRef.current);
    if (next !== null) setText(next);
  }, [value]);
  useEffect(() => {
    inputRef.current?.setCustomValidity(message ?? invalidMessage ?? "");
  }, [message, invalidMessage]);
  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form || value !== undefined) return;
    const reset = () => {
      setText(dateInputText(defaultValue ?? ""));
      setShown(false);
    };
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, [value, defaultValue]);

  const change = (next: string) => {
    setText(next);
    const told = dateInputTyping(next);
    if (told !== null) onChange?.({ target: { value: told } });
  };
  const leave = () => {
    setShown(true);
    const left = dateInputLeave(text);
    setText(left.text);
    if (left.notify !== null) onChange?.({ target: { value: left.notify } });
  };
  const openCalendar = () => {
    try {
      pickerRef.current?.showPicker();
    } catch {
      inputRef.current?.focus();
    }
  };

  return (
    <span className="date-input">
      <input
        {...rest}
        ref={inputRef}
        className={cx("input", className)}
        type="text"
        inputMode="text"
        autoComplete="off"
        placeholder={placeholder}
        data-date-field={name}
        aria-labelledby={rest["aria-label"] || rest["aria-labelledby"] ? rest["aria-labelledby"] : labelId}
        value={text}
        required={required}
        readOnly={readOnly}
        disabled={disabled}
        aria-invalid={rest["aria-invalid"] ?? (shown && message ? true : undefined)}
        onChange={(event) => change(event.target.value)}
        onBlur={leave}
      />
      {name ? <input type="hidden" name={name} value={wire} disabled={disabled} /> : null}
      {readOnly || disabled ? null : (
        <>
          <button type="button" className="date-input-btn" aria-label="Choose a date from a calendar" onClick={openCalendar}>
            <Icon name="cal" size={16} />
          </button>
          <input
            ref={pickerRef}
            className="date-input-native"
            type="date"
            tabIndex={-1}
            aria-hidden="true"
            value={day ?? ""}
            min={min}
            max={max}
            onChange={(event) => {
              setText(dateInputText(event.target.value));
              onChange?.({ target: { value: event.target.value } });
            }}
          />
        </>
      )}
      {shown && message ? (
        <span className="form-error" role="alert">
          {message}
        </span>
      ) : null}
    </span>
  );
}
