"use client";

import { useCallback, useEffect, useId, useRef, useState, type FocusEvent, type InputHTMLAttributes, type KeyboardEvent, type MouseEvent } from "react";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { useFieldLabelId } from "./use-field-label-id";
import { cx } from "./cx";
import { dateInputMessage } from "./date-input-message";
import { dateInputLeave } from "./date-input-leave";
import { dateInputSync } from "./date-input-sync";
import { dateInputText } from "./date-input-text";
import { dateInputTyping } from "./date-input-typing";
import { dateInputWire } from "./date-input-wire";
import { announceDatePick } from "./announce-date-pick";
import { parseDateInput } from "@/lib/time/parse-date-input";
import { calendarKeyAction } from "./calendar-key-action";
import { CalendarPopover } from "./CalendarPopover";
import { DateCalendar } from "./DateCalendar";
import { DateInputToday } from "./DateInputToday";
import { dateInputOffersToday } from "./date-input-offers-today";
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
  /** The Today button in the box. Off where a past or future day is asked for by nature (date of birth, incorporation, expiry). */
  todayShortcut?: boolean;
}

// The app's date box: a text box that shows and accepts "1 Dec 2026", day-first "01/12/2026" and short years ("1/12/26",
// "28sep25"; never month first). A click anywhere in the box, or on the calendar button, opens our own calendar; ArrowDown opens
// it from the keyboard and moves into it. Today in the box fills in Singapore's today, as typing "today" or "t" does. The form receives "YYYY-MM-DD" under name, so the server is unchanged. Text that is not
// a date is sent as typed, so the server refuses it with a message instead of saving a blank. Use it for every date field.
export function DateInput({ name, value, defaultValue, onChange, min, max, invalidMessage, todayShortcut = true, required, readOnly, disabled, className, placeholder = "e.g. 1 Dec 2026", onClick, onKeyDown, onBlur, ...rest }: DateInputProps) {
  const initial = dateInputText(value ?? defaultValue ?? "");
  const [text, setText] = useState(initial);
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState(false);
  const [focusGrid, setFocusGrid] = useState(0);
  const textRef = useRef(text);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const hiddenRef = useRef<HTMLInputElement>(null);
  const listedRef = useRef<HTMLSelectElement>(null);
  textRef.current = text;
  // The calendar follows a date typed in full; a half-typed year (1/12/20) must not flash as 2020.
  const day = parseDateInput(text);
  const message = dateInputMessage(text, min, max);
  const stored = value ?? defaultValue;
  const wire = dateInputWire(text, stored);
  const labelId = useFieldLabelId();
  const calendarId = useId();
  const editable = !readOnly && !disabled;
  const calendarOpen = open && editable;
  const today = singaporeDayKey(new Date());
  const offersToday = dateInputOffersToday({ text, today, min, max, editable, shortcut: todayShortcut });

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
      setOpen(false);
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
    const left = dateInputLeave(text, stored);
    setText(left.text);
    if (left.notify !== null) onChange?.({ target: { value: left.notify } });
  };
  const close = useCallback(() => {
    setOpen(false);
    setFocusGrid(0);
  }, []);
  // Closing with Escape or after a pick gives focus back to the box; opening is only by a click or a key, so this does not reopen.
  const closeToBox = useCallback(() => {
    close();
    inputRef.current?.focus();
  }, [close]);
  const pick = (picked: string) => {
    setText(dateInputText(picked));
    onChange?.({ target: { value: picked } });
    announceDatePick(hiddenRef.current, wrapRef.current ?? document, listedRef.current);
    closeToBox();
  };
  const onCalendarClose = useCallback(
    (reason: "escape" | "outside") => (reason === "escape" ? closeToBox() : close()),
    [close, closeToBox],
  );

  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || !editable) return;
    if (event.key === "Tab") return close();
    const action = calendarKeyAction(event.key, event.altKey, open);
    if (action === null) return;
    if (action === "commit") return leave(); // the default action (submit) goes on
    event.preventDefault();
    if (action === "close") return close();
    setOpen(true);
    setFocusGrid((count) => count + 1);
  };
  const blur = (event: FocusEvent<HTMLInputElement>) => {
    onBlur?.(event);
    leave();
    const next = event.relatedTarget as Node | null;
    if (next && !wrapRef.current?.contains(next) && !document.getElementById(calendarId)?.contains(next)) close();
  };
  const iconPress = (event: MouseEvent<HTMLButtonElement>) => {
    if (open) return closeToBox();
    setOpen(true);
    // A keyboard press (detail 0) goes into the calendar; a mouse press keeps the caret in the box.
    if (event.detail === 0) setFocusGrid((count) => count + 1);
    else inputRef.current?.focus();
  };

  return (
    <span className={cx("date-input", offersToday && "has-today", text.length > placeholder.length && "long-date")} ref={wrapRef}>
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
        role={editable ? "combobox" : undefined}
        aria-haspopup={editable ? "dialog" : undefined}
        aria-expanded={editable ? calendarOpen : undefined}
        aria-controls={calendarOpen ? calendarId : undefined}
        aria-invalid={rest["aria-invalid"] ?? (shown && message ? true : undefined)}
        onChange={(event) => change(event.target.value)}
        onClick={(event) => {
          onClick?.(event);
          if (editable && !event.defaultPrevented) setOpen(true);
        }}
        onKeyDown={keyDown}
        onBlur={blur}
      />
      {name ? <input ref={hiddenRef} type="hidden" name={name} value={wire} disabled={disabled} /> : null}
      {/* Nobody sees, reaches or posts this: a pick is told to React's onChange from it (announceDatePick). */}
      {editable ? <select ref={listedRef} hidden disabled aria-hidden="true" /> : null}
      {offersToday ? (
        // The day is read again at the press: the page may have been open since yesterday.
        <DateInputToday labelId={rest["aria-labelledby"] ?? labelId} label={rest["aria-label"]} onPress={() => pick(singaporeDayKey(new Date()))} />
      ) : null}
      {editable ? (
        <button
          type="button"
          className="date-input-btn"
          aria-label="Choose a date from a calendar"
          aria-haspopup="dialog"
          aria-expanded={calendarOpen}
          aria-controls={calendarOpen ? calendarId : undefined}
          onMouseDown={(event) => event.preventDefault()}
          onClick={iconPress}
        >
          <Icon name="cal" size={16} />
        </button>
      ) : null}
      {calendarOpen ? (
        <CalendarPopover id={calendarId} anchorRef={wrapRef} onClose={onCalendarClose}>
          <DateCalendar
            id={calendarId + "-panel"}
            value={day ?? ""}
            today={today}
            min={min}
            max={max}
            focusGrid={focusGrid}
            onPick={pick}
          />
        </CalendarPopover>
      ) : null}
      {shown && message ? (
        <span className="form-error" role="alert">
          {message}
        </span>
      ) : null}
    </span>
  );
}
