"use client";

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from "react";
import { calendarFocusLeft } from "./calendar-focus-left";
import { CALENDAR_HEIGHT, CALENDAR_WIDTH } from "./calendar-constants";
import { calendarPopoverPosition, type CalendarPlace } from "./calendar-popover-position";
import { OverlayPortal } from "./OverlayPortal";
import { watchCalendarEscape } from "./watch-calendar-escape";

export interface CalendarPopoverProps {
  id: string;
  anchorRef: RefObject<HTMLElement | null>; // the .date-input wrapper
  onClose: (reason: "escape" | "outside") => void;
  children: ReactNode;
}

// The calendar drawn over the page: under the body (so no table or dialog clips it), fixed in place, placed beside its box.
export function CalendarPopover({ id, anchorRef, onClose, children }: CalendarPopoverProps) {
  const popRef = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<CalendarPlace>({ top: 0, left: 0, width: CALENDAR_WIDTH, maxHeight: CALENDAR_HEIGHT });

  useLayoutEffect(() => {
    const placeNow = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      setPlace(
        calendarPopoverPosition(
          anchor.getBoundingClientRect(),
          { width: window.innerWidth, height: window.innerHeight },
          { width: CALENDAR_WIDTH, height: popRef.current?.scrollHeight || CALENDAR_HEIGHT },
        ),
      );
    };
    placeNow();
    window.addEventListener("resize", placeNow);
    window.addEventListener("scroll", placeNow, true);
    return () => {
      window.removeEventListener("resize", placeNow);
      window.removeEventListener("scroll", placeNow, true);
    };
  }, [anchorRef]);

  useEffect(() => {
    const stopEscape = watchCalendarEscape(document, () => onClose("escape"));
    const pressedOutside = (event: Event) => {
      const target = event.target as Node | null;
      if (popRef.current?.contains(target) || anchorRef.current?.contains(target)) return;
      onClose("outside");
    };
    document.addEventListener("mousedown", pressedOutside);
    document.addEventListener("touchstart", pressedOutside);
    return () => {
      stopEscape();
      document.removeEventListener("mousedown", pressedOutside);
      document.removeEventListener("touchstart", pressedOutside);
    };
  }, [anchorRef, onClose]);

  // Focus leaving the calendar for anywhere but the box (Tab past Today, onto nothing, say) closes it and gives focus back to the
  // box. Checked one tick later, when focus has settled (a redrawn day button hands focus on first).
  const focusLeft = () => {
    setTimeout(() => {
      if (calendarFocusLeft(document.activeElement, popRef.current, anchorRef.current)) onClose("escape");
    }, 0);
  };

  // A press on the calendar keeps focus in the box; the month and year choosers still open.
  const keepFocus = (event: MouseEvent<HTMLDivElement>) => {
    const tag = (event.target as HTMLElement).tagName;
    if (tag !== "SELECT" && tag !== "OPTION") event.preventDefault();
  };

  return (
    <OverlayPortal>
      <div
        ref={popRef}
        id={id}
        className="cal-pop"
        role="dialog"
        aria-label="Choose a date"
        style={{ top: place.top, left: place.left, width: place.width, maxHeight: place.maxHeight }}
        data-keeps-parent-open
        onMouseDown={keepFocus}
        onBlur={focusLeft}
      >
        {children}
      </div>
    </OverlayPortal>
  );
}
