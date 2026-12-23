"use client";

import { useId, useState } from "react";
import { dateRangeMessage } from "@/lib/validation/date-range-message";
import { DateInput } from "./DateInput";
import { FieldLabelProvider } from "./FieldLabelProvider";

export interface DateRangeFieldsProps {
  fromName: string;
  toName: string;
  fromLabel: string;
  toLabel: string;
  defaultFrom?: string;
  defaultTo?: string;
}

// Two date boxes, each with its label showing above it (From and To, or the filter's own words), for a plain GET filter form. When To is before From the message shows under them and the form cannot be
// sent (the To box is marked invalid), so a reversed range never reaches the page.
export function DateRangeFields({ fromName, toName, fromLabel, toLabel, defaultFrom = "", defaultTo = "" }: DateRangeFieldsProps) {
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(defaultTo);
  const id = useId();
  const message = dateRangeMessage(from, to);
  return (
    <>
      <label className="date-range-field">
        <span id={id + "-from"}>{fromLabel}</span>
        <FieldLabelProvider id={id + "-from"}>
          <DateInput name={fromName} value={from} onChange={(event) => setFrom(event.target.value)} />
        </FieldLabelProvider>
      </label>
      <label className="date-range-field">
        <span id={id + "-to"}>{toLabel}</span>
        <FieldLabelProvider id={id + "-to"}>
          <DateInput
            name={toName}
            value={to}
            aria-invalid={message ? true : undefined}
            invalidMessage={message}
            onChange={(event) => setTo(event.target.value)}
          />
        </FieldLabelProvider>
      </label>
      {message ? (
        <p className="form-error" role="alert">
          {message}
        </p>
      ) : null}
    </>
  );
}
