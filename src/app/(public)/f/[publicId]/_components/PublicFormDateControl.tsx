"use client";

import { useEffect, useRef, useState } from "react";
import { DateInput } from "@/components/ui/DateInput";
import { FieldLabelProvider } from "@/components/ui/FieldLabelProvider";
import { readReferencedAnswers } from "@/lib/forms/checks/read-referenced-answers";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { dateBounds } from "@/lib/forms/checks/date-bounds";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { asksPastOrFutureDay } from "@/lib/time/asks-past-or-future-day";
import { answerInputName } from "@/server/forms/public/answer-input-name";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import type { PublicFieldAria } from "./public-field-aria";
import { announceTypedDate } from "./announce-typed-date";

export interface PublicFormDateControlProps {
  field: PublicFormField;
  value: string;
  id: string;
  aria: PublicFieldAria;
  /** The Singapore day, passed by the server so the page never reads the clock while it renders. */
  today: string;
}

// A date question. With no script it is a native date box, which posts YYYY-MM-DD whatever the browser shows. Once script runs it
// becomes the app's own date box (typed "1 Dec 2026" or day-first, our calendar), which posts the same YYYY-MM-DD. The swap keeps what
// was entered and the focus, and stays on the browser's box while a date is half typed (a native box reads that as empty, so it could not be copied).
// Fixed bounds are on the server markup; a relative bound follows the other date box as the person types or picks, and is never in
// the markup: with script off a stale one could stop a submit in the browser, and the server checks every bound anyway.
// The Today button in the box fills in the browser's Singapore day, and is left out for a birth, expiry or incorporation date.
// Always-today shows today and cannot change.
export function PublicFormDateControl({ field, value, id, aria, today }: PublicFormDateControlProps) {
  const ref = useRef<HTMLInputElement>(null);
  const [house, setHouse] = useState(false);
  const [start, setStart] = useState(value);
  const [refocus, setRefocus] = useState(false);
  const rules = readFieldValidation(field.validation);
  const name = answerInputName(field.key);
  const alwaysToday = rules.alwaysDefaultToday === true;
  // The day the bounds count from: the server's at first, then the browser's once that is later (a page left open past midnight). It is read
  // again whenever the person is in the box, types or picks, and never goes back, so a slow clock cannot refuse the server's today.
  const [day, setDay] = useState(today);
  const readDay = () => {
    const now = singaporeDayKey(new Date());
    setDay((last) => (now > last ? now : last));
  };
  const fixed = dateBounds({ ...rules, minDateFieldKey: null, maxDateFieldKey: null }, {}, day);
  const [related, setRelated] = useState<{ min?: string; max?: string }>(fixed);
  // The questions this bound reads: the other dates, and the answers a conditional offset ("14 days unless short notice") depends on.
  const references = [rules.minDateFieldKey, rules.maxDateFieldKey, rules.minDateOffsetDaysWhen?.fieldKey, rules.maxDateOffsetDaysWhen?.fieldKey].filter(
    (key): key is string => typeof key === "string" && key.trim() !== "",
  );
  const bounds = references.length > 0 ? related : fixed;

  // Swap to the house box once script runs. While a date is half typed (a native box reads that as empty) it stays: the swap would lose
  // the typing. It happens when the person leaves the box with the date complete or empty; Continue reports an unfinished one.
  useEffect(() => {
    const input = ref.current;
    const swap = () => {
      // A refused date comes back as the typed text, which the browser's box cannot show: start the app's box with that text.
      const shown = input?.value ?? value;
      setStart(shown === "" && value !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(value) ? value : shown);
      setRefocus(typeof document !== "undefined" && input !== null && document.activeElement === input);
      setHouse(true);
    };
    if (!input?.validity.badInput) return swap();
    const onBlur = () => {
      if (input.validity.badInput) return;
      input.removeEventListener("blur", onBlur);
      swap();
    };
    input.addEventListener("blur", onBlur);
    return () => input.removeEventListener("blur", onBlur);
    // Runs once, when the page starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Back in the box the person was typing in.
  useEffect(() => {
    if (house && refocus) document.getElementById(id)?.focus();
  }, [house, refocus, id]);

  useEffect(() => {
    const form = house ? (document.getElementById(id) as HTMLInputElement | null)?.form : null;
    if (!form || references.length === 0) return;
    const update = () => {
      const next = dateBounds(rules, readReferencedAnswers(form.elements, references), day);
      setRelated((last) => (last.min === next.min && last.max === next.max ? last : next));
    };
    update();
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    return () => {
      form.removeEventListener("input", update);
      form.removeEventListener("change", update);
    };
    // The references come from the question, which does not change while the page is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [house, field.key, day]);

  if (house) {
    return (
      <FieldLabelProvider id={aria["aria-label"] ? undefined : id + "-label"}>
        <DateInput
          id={id}
          name={name}
          defaultValue={alwaysToday ? today : start}
          min={bounds.min}
          max={bounds.max}
          required={field.isRequired}
          readOnly={alwaysToday || field.isReadOnly}
          todayShortcut={!asksPastOrFutureDay(field.label, field.key)}
          // Every keystroke changes what the box posts (half-typed and unreadable text too), so the form is told on each one.
          // Leaving the box or pressing Enter only rewrites the text, so nothing is said then: a late event would take a fresh mark off.
          // A pick from the calendar tells the form by itself.
          onInput={() => {
            readDay();
            announceTypedDate(id);
          }}
          onFocus={readDay}
          onChange={readDay}
          {...aria}
        />
      </FieldLabelProvider>
    );
  }
  // The first draw, and the whole page with script off. Its relative bound is left out (see above).
  return (
    <input
      ref={ref}
      id={id}
      type="date"
      name={name}
      defaultValue={alwaysToday ? today : value}
      min={fixed.min}
      max={fixed.max}
      required={field.isRequired}
      readOnly={alwaysToday || field.isReadOnly}
      className="input"
      {...aria}
    />
  );
}
