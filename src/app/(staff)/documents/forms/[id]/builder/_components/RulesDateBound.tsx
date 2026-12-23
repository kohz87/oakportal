"use client";

import { useState } from "react";
import { DateInput, Field, SelectInput, TextInput } from "@/components/ui";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";

type FixedMode = "none" | "fixed" | "today";

export interface RulesDateBoundProps {
  side: "min" | "max";
  rules: FieldValidation;
  dateFields: { key: string; label: string }[];
}

// One end of a date range. An imported question can hold both a fixed limit (a day or today) and a count from another date question
// on the same end, so both are always shown and each is saved only when it was changed. The fixed limit posts as date-mode:<side>.
export function RulesDateBound({ side, rules, dateFields }: RulesDateBoundProps) {
  const fixedDay = side === "min" ? rules.minDate : rules.maxDate;
  const reference = (side === "min" ? rules.minDateFieldKey : rules.maxDateFieldKey) ?? "";
  const [mode, setMode] = useState<FixedMode>(fixedDay === "today" ? "today" : fixedDay ? "fixed" : "none");
  const picks = [{ value: "", label: "Not counted from another date" }, ...dateFields.map((field) => ({ value: field.key, label: field.label }))];
  // A stored question that is not in the list of date questions stays an option, so a save never drops it.
  if (reference !== "" && !dateFields.some((field) => field.key === reference)) picks.push({ value: reference, label: "A question that is no longer a date question" });
  const title = side === "min" ? "Earliest date" : "Latest date";
  return (
    <div className="stack">
      <Field label={title}>
        <SelectInput
          name={"date-mode:" + side}
          value={mode}
          onChange={(event) => setMode(event.target.value as FixedMode)}
          options={[
            { value: "none", label: "No fixed limit" },
            { value: "fixed", label: "A fixed date" },
            { value: "today", label: "Today" },
          ]}
        />
      </Field>
      {mode === "fixed" ? (
        <Field label="Date">
          <DateInput name={"rule:" + side + "Date"} todayShortcut={false} defaultValue={fixedDay && fixedDay !== "today" ? fixedDay : ""} />
        </Field>
      ) : null}
      <Field label={title + ": counted from another date"}>
        <SelectInput name={"rule:" + side + "DateFieldKey"} defaultValue={reference} options={picks} />
      </Field>
      <Field label="Days (minus to go back)">
        <TextInput type="number" step={1} name={"rule:" + side + "DateOffsetDays"} defaultValue={side === "min" ? rules.minDateOffsetDays : rules.maxDateOffsetDays} />
      </Field>
      <Field label="Months (minus to go back)">
        <TextInput type="number" step={1} name={"rule:" + side + "DateOffsetMonths"} defaultValue={side === "min" ? rules.minDateOffsetMonths : rules.maxDateOffsetMonths} />
      </Field>
    </div>
  );
}
