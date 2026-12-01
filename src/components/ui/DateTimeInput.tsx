"use client";

import { useState } from "react";
import { parseTimeInput } from "@/lib/time/parse-time-input";
import { farFutureDateMessage } from "@/lib/validation/far-future-date-message";
import { DateInput } from "./DateInput";
import { dateTimeWire } from "./date-time-wire";
import { FieldWarning } from "./FieldWarning";

export interface DateTimeInputProps {
  /** The form field that carries the moment, as "YYYY-MM-DDTHH:mm" (Singapore time, 24-hour), or "" when both boxes are empty. */
  name: string;
}

// A date box plus a 24-hour time box ("14:05"), with a warning when the date is more than 5 years away. A date with no time
// means 00:00 that day. Used where a moment, not only a day, is recorded.
export function DateTimeInput({ name }: DateTimeInputProps) {
  const [day, setDay] = useState("");
  const [raw, setRaw] = useState("");
  const [time, setTime] = useState("");
  const clock = parseTimeInput(time);
  return (
    <span className="date-time-input">
      <DateInput
        aria-label="Date"
        onInput={(event) => {
          setRaw(event.currentTarget.value);
          setDay("");
        }}
        onChange={(event) => {
          setDay(event.target.value);
          setRaw(event.target.value);
        }}
      />
      <input
        className="input"
        type="text"
        autoComplete="off"
        aria-label="Time, 24-hour"
        placeholder="e.g. 14:05"
        value={time}
        aria-invalid={time.trim() !== "" && !clock ? true : undefined}
        onChange={(event) => setTime(event.target.value)}
        onBlur={() => clock && setTime(clock)}
      />
      <input type="hidden" name={name} value={dateTimeWire(day, raw, time)} />
      <FieldWarning>{farFutureDateMessage(day)}</FieldWarning>
    </span>
  );
}
