import { describe, expect, it } from "vitest";
import { CALENDAR_MIN_HEIGHT } from "./calendar-constants";
import { calendarPopoverPosition } from "./calendar-popover-position";

const SIZE = { width: 312, height: 372 };
const PHONE = { width: 390, height: 844 };

describe("calendarPopoverPosition", () => {
  it("opens under the box, 4px below it", () => {
    const anchor = { top: 100, bottom: 142, left: 24, right: 366 };
    expect(calendarPopoverPosition(anchor, PHONE, SIZE)).toEqual({ top: 146, left: 24, width: 312, maxHeight: 372 });
  });
  it("moves in from the right edge so the calendar fits a 390px phone", () => {
    const anchor = { top: 100, bottom: 142, left: 250, right: 366 };
    expect(calendarPopoverPosition(anchor, PHONE, SIZE).left).toBe(62);
  });
  it("opens above the box when there is no room below", () => {
    const anchor = { top: 700, bottom: 742, left: 24, right: 366 };
    expect(calendarPopoverPosition(anchor, PHONE, SIZE).top).toBe(324);
  });
  it("narrows to a 320px screen", () => {
    const anchor = { top: 100, bottom: 142, left: 24, right: 366 };
    expect(calendarPopoverPosition(anchor, { width: 320, height: 640 }, SIZE)).toMatchObject({ width: 288, left: 16 });
  });
  it("takes the roomier side and scrolls inside, never over the box, while that side is at least the minimum height", () => {
    const anchor = { top: 100, bottom: 142, left: 24, right: 400 };
    expect(calendarPopoverPosition(anchor, { width: 844, height: 390 }, SIZE)).toEqual({ top: 146, left: 24, width: 312, maxHeight: 228 });
  });
  it("on a phone turned on its side, never shrinks below the minimum height and stays on the screen", () => {
    for (const top of [20, 100, 150, 200, 250, 300]) {
      const anchor = { top, bottom: top + 42, left: 24, right: 400 };
      const place = calendarPopoverPosition(anchor, { width: 844, height: 390 }, SIZE);
      expect(place.maxHeight).toBeGreaterThanOrEqual(CALENDAR_MIN_HEIGHT);
      expect(place.top).toBeGreaterThanOrEqual(16);
      expect(place.top + place.maxHeight).toBeLessThanOrEqual(390 - 16);
    }
    const mid = calendarPopoverPosition({ top: 150, bottom: 192, left: 24, right: 400 }, { width: 844, height: 390 }, SIZE);
    expect(mid).toEqual({ top: 174, left: 24, width: 312, maxHeight: 200 });
  });
  it("never overlaps the box, wherever the box is", () => {
    for (const top of [20, 150, 300, 420, 600, 760]) {
      const anchor = { top, bottom: top + 42, left: 24, right: 366 };
      for (const height of [640, 844]) {
        const place = calendarPopoverPosition(anchor, { width: 390, height }, SIZE);
        const overlaps = place.top < anchor.bottom && place.top + place.maxHeight > anchor.top;
        expect(overlaps).toBe(false);
      }
    }
  });
  it("places a calendar beside a box on a desktop screen", () => {
    const anchor = { top: 200, bottom: 242, left: 300, right: 700 };
    expect(calendarPopoverPosition(anchor, { width: 1280, height: 800 }, SIZE)).toEqual({
      top: 246,
      left: 300,
      width: 312,
      maxHeight: 372,
    });
  });
});
