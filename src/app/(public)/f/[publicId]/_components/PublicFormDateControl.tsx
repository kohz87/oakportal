"use client";

import { useEffect, useRef } from "react";
import { readReferencedAnswers } from "@/lib/forms/checks/read-referenced-answers";
import { dateBounds } from "@/lib/forms/checks/date-bounds";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { answerInputName } from "@/server/forms/public/answer-input-name";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import type { PublicFieldAria } from "./public-field-aria";

export interface PublicFormDateControlProps {
  field: PublicFormField;
  value: string;
  id: string;
  aria: PublicFieldAria;
  /** The Singapore day, passed by the server so the page never reads the clock while it renders. */
  today: string;
}

// A native date box. Its fixed bounds (a date, or today) are on the page; a relative bound follows the other date box as the person
// types or picks. The relative bound is never in the markup: with script off a stale one could stop a submit in the browser, and
// the server checks every bound anyway. Always-today shows today and cannot change.
export function PublicFormDateControl({ field, value, id, aria, today }: PublicFormDateControlProps) {
  const ref = useRef<HTMLInputElement>(null);
  const rules = readFieldValidation(field.validation);
  const name = answerInputName(field.key);
  const alwaysToday = rules.alwaysDefaultToday === true;
  const bounds = dateBounds({ ...rules, minDateFieldKey: null, maxDateFieldKey: null }, {}, today);
  // The questions this bound reads: the other dates, and the answers a conditional offset ("14 days unless short notice") depends on.
  const references = [rules.minDateFieldKey, rules.maxDateFieldKey, rules.minDateOffsetDaysWhen?.fieldKey, rules.maxDateOffsetDaysWhen?.fieldKey].filter(
    (key): key is string => typeof key === "string" && key.trim() !== "",
  );

  useEffect(() => {
    const input = ref.current;
    const form = input?.form;
    if (!input || !form || references.length === 0) return;
    const update = () => {
      const next = dateBounds(rules, readReferencedAnswers(form.elements, references), today);
      input.min = next.min ?? "";
      input.max = next.max ?? "";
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
  }, [field.key, today]);

  return (
    <input
      ref={ref}
      id={id}
      type="date"
      name={name}
      defaultValue={alwaysToday ? today : value}
      min={bounds.min}
      max={bounds.max}
      required={field.isRequired}
      readOnly={alwaysToday || field.isReadOnly}
      className="input"
      {...aria}
    />
  );
}
