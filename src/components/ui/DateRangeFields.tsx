"use client";

import { useEffect, useRef, useState } from "react";
import { dateRangeMessage } from "@/lib/validation/date-range-message";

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
  const toRef = useRef<HTMLInputElement>(null);
  const message = dateRangeMessage(from, to);
  useEffect(() => {
    toRef.current?.setCustomValidity(message ?? "");
  }, [message]);
  return (
    <>
      <label className="date-range-field">
        <span>{fromLabel}</span>
        <input className="input" name={fromName} type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
      </label>
      <label className="date-range-field">
        <span>{toLabel}</span>
        <input
          className="input"
          ref={toRef}
          name={toName}
          type="date"
          value={to}
          aria-invalid={message ? true : undefined}
          onChange={(event) => setTo(event.target.value)}
        />
      </label>
      {message ? (
        <p className="form-error" role="alert">
          {message}
        </p>
      ) : null}
    </>
  );
}
