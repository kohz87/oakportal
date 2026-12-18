"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CalendarGrid } from "./CalendarGrid";
import { CalendarHeader } from "./CalendarHeader";
import { calendarStartDay } from "./calendar-start-day";
import { clampDay } from "./clamp-day";
import { moveCalendarDay } from "./move-calendar-day";
import { shiftDayMonths } from "./shift-day-months";

export interface DateCalendarProps {
  id: string;
  value: string; // the day in the box as a day key, or "" (not readable or empty)
  today: string; // Singapore today as a day key
  min?: string;
  max?: string;
  focusGrid: number; // goes up each time focus should move into the grid
  onPick: (day: string) => void;
}

// The calendar panel. It knows nothing about the text box: the caller places it and handles the pick.
export function DateCalendar({ id, value, today, min, max, focusGrid, onPick }: DateCalendarProps) {
  const [active, setActive] = useState(() => calendarStartDay(value, today, min, max));
  const [focusToken, setFocusToken] = useState(0);
  const seenFocusGrid = useRef(0);

  // A typed or picked day moves the calendar to it.
  useEffect(() => {
    if (value) setActive(calendarStartDay(value, today, min, max));
  }, [value, today, min, max]);

  // The caller asks for focus in the grid by raising focusGrid (a calendar that opens with a raised number takes focus at once).
  useEffect(() => {
    if (seenFocusGrid.current === focusGrid) return;
    seenFocusGrid.current = focusGrid;
    setFocusToken((token) => token + 1);
  }, [focusGrid]);

  const year = Number(active.slice(0, 4));
  const month = Number(active.slice(5, 7));

  const onGridKey = (event: KeyboardEvent<HTMLElement>) => {
    const next = moveCalendarDay(active, event.key, event.shiftKey, { min, max });
    if (next === null) return;
    event.preventDefault();
    setActive(next);
    setFocusToken((token) => token + 1);
  };

  const onShow = (shownYear: number, shownMonth: number) => {
    const months = (shownYear * 12 + shownMonth) - (year * 12 + month);
    setActive(clampDay(shiftDayMonths(active, months), min, max));
  };

  const todayBlocked = clampDay(today, min, max) !== today;

  return (
    <div id={id} className="cal">
      <CalendarHeader year={year} month={month} min={min} max={max} onShow={onShow} />
      <CalendarGrid
        year={year}
        month={month}
        value={value}
        active={active}
        today={today}
        min={min}
        max={max}
        focusToken={focusToken}
        onPick={onPick}
        onKeyDown={onGridKey}
      />
      <button type="button" className="cal-today" disabled={todayBlocked} onClick={() => onPick(today)}>
        Today
      </button>
    </div>
  );
}
