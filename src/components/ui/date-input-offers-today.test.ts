import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { addCalendarDays } from "@/lib/deadlines/add-calendar-days";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { clampDay } from "./clamp-day";
import { dateInputOffersToday } from "./date-input-offers-today";
import { dateInputText } from "./date-input-text";

const today = "2026-12-23";
const base = { text: "", today, editable: true, shortcut: true };

describe("dateInputOffersToday", () => {
  it("offers Today in an empty box and beside another day, not beside today", () => {
    expect(dateInputOffersToday(base)).toBe(true);
    expect(dateInputOffersToday({ ...base, text: "  " })).toBe(true);
    expect(dateInputOffersToday({ ...base, text: "28 Sep 2026" })).toBe(true);
    for (const text of ["23 Dec 2026", "23/12/2026", "23/12/26", "2026-12-23"]) expect(dateInputOffersToday({ ...base, text }), text).toBe(false);
  });
  it("leaves the box to the person while the text is not a date", () => {
    for (const text of ["2", "28 Se", "banana"]) expect(dateInputOffersToday({ ...base, text }), text).toBe(false);
  });
  it("offers nothing outside min and max, in a locked box, or with the shortcut off", () => {
    expect(dateInputOffersToday({ ...base, min: "2026-12-24" })).toBe(false);
    expect(dateInputOffersToday({ ...base, max: "2026-12-22" })).toBe(false);
    expect(dateInputOffersToday({ ...base, min: today, max: today })).toBe(true);
    expect(dateInputOffersToday({ ...base, editable: false })).toBe(false);
    expect(dateInputOffersToday({ ...base, shortcut: false })).toBe(false);
  });
  it("property: is offered exactly when the day may be chosen and the box is empty or holds another day", () => {
    const day = fc.integer({ min: -400, max: 400 }).map((days) => addCalendarDays(singaporeDayKey(new Date("2026-12-23T04:00:00Z")), days));
    const near = fc.integer({ min: -2, max: 2 }).map((days) => addCalendarDays(today, days));
    const some = fc.oneof(day, near);
    fc.assert(
      fc.property(fc.option(some, { nil: undefined }), fc.option(some, { nil: undefined }), fc.option(some, { nil: "" }), fc.boolean(), fc.boolean(), (min, max, held, editable, shortcut) => {
        const allowed = (!min || min <= today) && (!max || max >= today);
        // The calendar's own Today button is dead exactly when clampDay moves today.
        expect(clampDay(today, min, max) === today).toBe(allowed);
        expect(dateInputOffersToday({ text: dateInputText(held), today, min, max, editable, shortcut })).toBe(allowed && editable && shortcut && held !== today);
      }),
    );
  });
});
