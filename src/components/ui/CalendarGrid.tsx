"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { formatDayKey } from "@/lib/time/format-day-key";
import { MONTH_LABELS, WEEKDAY_LABELS } from "./calendar-constants";
import { calendarMonthGrid } from "./calendar-month-grid";
import { cx } from "./cx";

export interface CalendarGridProps {
  year: number;
  month: number; // the month shown
  value: string; // the picked day, "" when none
  active: string; // the day that takes Tab and focus (roving)
  today: string;
  min?: string;
  max?: string;
  focusToken: number; // when it changes, focus moves to the active day's button
  onPick: (day: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

export function CalendarGrid({ year, month, value, active, today, min, max, focusToken, onPick, onKeyDown }: CalendarGridProps) {
  const groupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focusToken === 0) return;
    // The one day with tabIndex 0 is the active day, so focus follows it without the header's month changes stealing focus.
    const day = groupRef.current?.querySelector<HTMLButtonElement>('[data-day][tabindex="0"]');
    day?.focus({ preventScroll: true });
    // The popover can be short on a landscape phone and scrolls inside: keep the focused day in view there (not the page).
    day?.scrollIntoView?.({ block: "nearest" });
  }, [focusToken]);

  return (
    <>
      <div className="cal-weekdays" aria-hidden="true">
        {WEEKDAY_LABELS.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <div
        ref={groupRef}
        role="group"
        className="cal-grid"
        aria-label={`${MONTH_LABELS[month - 1]} ${year}`}
        onKeyDown={onKeyDown}
      >
        {calendarMonthGrid(year, month).map((day) => {
          const outside = Number(day.slice(5, 7)) !== month;
          const blocked = Boolean(min && day < min) || Boolean(max && day > max);
          return (
            <button
              key={day}
              type="button"
              className={cx("cal-day", outside && "cal-out", day === today && "cal-now")}
              data-day={day}
              aria-label={formatDayKey(day)}
              aria-pressed={day === value}
              tabIndex={day === active ? 0 : -1}
              disabled={blocked}
              onClick={() => onPick(day)}
            >
              {Number(day.slice(8, 10))}
            </button>
          );
        })}
      </div>
    </>
  );
}
