"use client";

import { useEffect, useState } from "react";
import { parseTimeInput } from "@/lib/time/parse-time-input";
import { farFutureDateMessage } from "@/lib/validation/far-future-date-message";
import { DateInput } from "./DateInput";
import { dateTimeWire } from "./date-time-wire";
import { FieldWarning } from "./FieldWarning";

export interface DateTimeInputProps {
  /** The form field that carries the moment, as "YYYY-MM-DDTHH:mm" (Singapore time, 24-hour), or "" when both boxes are empty. */
  name: string;
  /** Starting moment, as "YYYY-MM-DDTHH:mm" (Singapore time, 24-hour). Left out: both boxes start empty. */
  defaultValue?: string;
  /** Editing a saved moment: a blank time box keeps the saved time of day (not 00:00), also when the date is moved. */
  keepSavedTime?: boolean;
  /** The Today button in the date box. Off where a blank time, which means 00:00 today, would do harm. */
  todayShortcut?: boolean;
  /** Told what the field posts, at the start and after each change, once it is drawn. */
  onWireChange?: (wire: string) => void;
}

// A date box plus a 24-hour time box ("14:05"), with a warning when the date is more than 5 years away. A date with no time
// means 00:00 that day, or the saved time when keepSavedTime is set. Used where a moment, not only a day, is recorded.
export function DateTimeInput({ name, defaultValue = "", keepSavedTime = false, todayShortcut = true, onWireChange }: DateTimeInputProps) {
  const [startDay = "", startTime = ""] = defaultValue.split("T");
  const [day, setDay] = useState(startDay);
  const [raw, setRaw] = useState(startDay);
  const [time, setTime] = useState(startTime);
  const clock = parseTimeInput(time);
  const wire = dateTimeWire(day, raw, time, keepSavedTime && startTime !== "" ? startTime : undefined);
  useEffect(() => onWireChange?.(wire), [wire, onWireChange]);
  return (
    <span className="date-time-input">
      <DateInput
        aria-label="Date"
        defaultValue={startDay}
        todayShortcut={todayShortcut}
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
      <input type="hidden" name={name} value={wire} />
      <FieldWarning>{farFutureDateMessage(day)}</FieldWarning>
    </span>
  );
}
