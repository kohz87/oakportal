"use client";

import { useState } from "react";
import { dateRangeMessage } from "@/lib/validation/date-range-message";
import { DateInput } from "./DateInput";

export interface DateRangeFieldsProps {
  fromName: string;
  toName: string;
  fromLabel: string;
  toLabel: string;
  defaultFrom?: string;
  defaultTo?: string;
}

// Two date boxes for a plain GET filter form. When To is before From the message shows under them and the form cannot be
// sent (the To box is marked invalid), so a reversed range never reaches the page.
export function DateRangeFields({ fromName, toName, fromLabel, toLabel, defaultFrom = "", defaultTo = "" }: DateRangeFieldsProps) {
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(defaultTo);
  const message = dateRangeMessage(from, to);
  return (
    <>
      <DateInput name={fromName} aria-label={fromLabel} value={from} onChange={(event) => setFrom(event.target.value)} />
      <DateInput
        name={toName}
        aria-label={toLabel}
        value={to}
        aria-invalid={message ? true : undefined}
        invalidMessage={message}
        onChange={(event) => setTo(event.target.value)}
      />
      {message ? (
        <p className="form-error" role="alert">
          {message}
        </p>
      ) : null}
    </>
  );
}
