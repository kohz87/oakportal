import { CALENDAR_GAP, CALENDAR_MARGIN, CALENDAR_MIN_HEIGHT } from "./calendar-constants";

export interface CalendarPlace {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

// Where the calendar goes for a box: directly under it when there is room, else directly above it, else on the roomier side with its
// height cut to fit (it scrolls inside, never under CALENDAR_MIN_HEIGHT). Over the box only when the screen is too short for that; always 16px inside the screen. Pure geometry, so the screen size is an input.
export function calendarPopoverPosition(
  anchor: { top: number; bottom: number; left: number; right: number },
  viewport: { width: number; height: number },
  size: { width: number; height: number },
): CalendarPlace {
  const width = Math.min(size.width, viewport.width - CALENDAR_MARGIN * 2);
  const maxHeight = Math.min(size.height, viewport.height - CALENDAR_MARGIN * 2);
  const left = Math.max(CALENDAR_MARGIN, Math.min(anchor.left, viewport.width - CALENDAR_MARGIN - width));
  const roomBelow = viewport.height - CALENDAR_MARGIN - (anchor.bottom + CALENDAR_GAP);
  const roomAbove = anchor.top - CALENDAR_GAP - CALENDAR_MARGIN;
  if (maxHeight <= roomBelow) return { top: anchor.bottom + CALENDAR_GAP, left, width, maxHeight };
  if (maxHeight <= roomAbove) return { top: anchor.top - CALENDAR_GAP - maxHeight, left, width, maxHeight };
  // Neither side holds it whole: take the roomier side and scroll inside, so it never covers the box.
  // Too short to use (a landscape phone): keep a floor and fall back to the fitted placement below the box, pulled up as far as the
  // screen's bottom margin needs, so the focused day stays in view.
  const floor = Math.min(CALENDAR_MIN_HEIGHT, maxHeight);
  if (Math.max(roomBelow, roomAbove) < floor) {
    const top = Math.min(anchor.bottom + CALENDAR_GAP, viewport.height - CALENDAR_MARGIN - floor);
    return { top: Math.max(CALENDAR_MARGIN, top), left, width, maxHeight: floor };
  }
  if (roomBelow >= roomAbove) return { top: anchor.bottom + CALENDAR_GAP, left, width, maxHeight: Math.max(0, roomBelow) };
  const room = Math.max(0, roomAbove);
  return { top: anchor.top - CALENDAR_GAP - room, left, width, maxHeight: room };
}
