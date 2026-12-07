import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { dateTimeWire } from "@/components/ui/date-time-wire";
import { futureDateMessage } from "@/lib/validation/future-date-message";
import { formatTimeText } from "./format-time-text";
import { isRealDayKey } from "./is-real-day-key";
import { parseDateInput } from "./parse-date-input";
import { parseTimeInput } from "./parse-time-input";
import { timeKeyProblem } from "./time-key-problem";

// Regression properties for bugs fixed in the "forms, dates and times" commits: typed times such as "2.30 p.m." or "1400 hrs"
// were refused or printed badly, a date box read month-first or cleared a date on a typo, and a made-up value reached a document.
const pad = (n: number) => String(n).padStart(2, "0");
const hour = fc.integer({ min: 0, max: 23 });
const minute = fc.integer({ min: 0, max: 59 });
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const realDay = fc
  .record({ y: fc.integer({ min: 1950, max: 2100 }), m: fc.integer({ min: 1, max: 12 }), d: fc.integer({ min: 1, max: 31 }) })
  .filter(({ y, m, d }) => isRealDayKey(y + "-" + pad(m) + "-" + pad(d)));

describe("typed times", () => {
  it("every way of writing the same time of day reads as the same 24-hour time", () => {
    fc.assert(
      fc.property(hour, minute, (h, m) => {
        const want = pad(h) + ":" + pad(m);
        const twelve = h % 12 || 12;
        const suffix = h < 12 ? "am" : "pm";
        const dotted = h < 12 ? "a.m." : "p.m.";
        const writings = [want, pad(h) + pad(m), pad(h) + pad(m) + " hrs", pad(h) + pad(m) + " hours", twelve + ":" + pad(m) + suffix, twelve + "." + pad(m) + " " + dotted, twelve + "." + pad(m) + suffix];
        for (const text of writings) expect(parseTimeInput(text), text).toBe(want);
      }),
      { numRuns: 200 },
    );
  });
  it("never returns anything but a real HH:mm, whatever was typed", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 14 }), (text) => {
        const clock = parseTimeInput(text);
        if (clock === null) return;
        expect(clock).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
      }),
      { numRuns: 400 },
    );
  });
  it("refuses hours past 23, minutes past 59 and 13 or more on a 12-hour clock", () => {
    fc.assert(
      fc.property(fc.integer({ min: 24, max: 99 }), minute, fc.integer({ min: 60, max: 99 }), fc.integer({ min: 13, max: 23 }), (h, m, badMinute, afternoon) => {
        expect(parseTimeInput(h + ":" + pad(m))).toBeNull();
        expect(parseTimeInput("10:" + badMinute)).toBeNull();
        expect(parseTimeInput(afternoon + ":00 pm")).toBeNull();
      }),
      { numRuns: 100 },
    );
  });
  it("prints a time as h:mm am or pm, the same whatever was typed, and keeps non-times as they were", () => {
    fc.assert(
      fc.property(hour, minute, (h, m) => {
        const printed = formatTimeText(pad(h) + pad(m) + " hrs");
        expect(printed).toBe((h % 12 || 12) + ":" + pad(m) + (h < 12 ? " am" : " pm"));
        expect(formatTimeText(printed)).toBe(printed);
      }),
      { numRuns: 200 },
    );
    expect(formatTimeText("2.30 p.m.")).toBe("2:30 pm");
    fc.assert(fc.property(fc.constantFrom("abc", "soon", "25:99", "noonish"), (text) => { expect(formatTimeText(text)).toBe(text); }));
  });
  it("a value in a time box that is not a time is a problem; a real time is not", () => {
    fc.assert(
      fc.property(hour, minute, (h, m) => {
        expect(timeKeyProblem("agmTime", pad(h) + ":" + pad(m))).toBeNull();
        expect(timeKeyProblem("agmTime", "abc" + h)).not.toBeNull();
      }),
      { numRuns: 60 },
    );
  });
});

describe("typed dates", () => {
  it("day first: every way of writing a real day reads as that day", () => {
    fc.assert(
      fc.property(realDay, ({ y, m, d }) => {
        const want = y + "-" + pad(m) + "-" + pad(d);
        const writings = [want, d + "/" + m + "/" + y, pad(d) + "-" + pad(m) + "-" + y, d + " " + MONTHS[m - 1] + " " + y, pad(d) + " " + MONTHS[m - 1]!.toUpperCase() + " " + y];
        for (const text of writings) expect(parseDateInput(text), text).toBe(want);
      }),
      { numRuns: 200 },
    );
  });
  it("never reads month first: a month above 12 in the second place is refused, not swapped", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 12 }), fc.integer({ min: 13, max: 28 }), fc.integer({ min: 1990, max: 2100 }), (a, b, y) => {
        expect(parseDateInput(a + "/" + b + "/" + y)).toBeNull();
        expect(parseDateInput(b + "/" + a + "/" + y)).toBe(y + "-" + pad(a) + "-" + pad(b));
      }),
      { numRuns: 150 },
    );
  });
  it("whatever is typed, the answer is a real day or null (a typo is refused, never turned into another date)", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 16 }), (text) => {
        const key = parseDateInput(text);
        if (key !== null) expect(isRealDayKey(key)).toBe(true);
      }),
      { numRuns: 400 },
    );
  });
  it("a date-and-time box posts day plus 24-hour time, and unreadable text as typed so the server refuses it", () => {
    fc.assert(
      fc.property(realDay, hour, minute, ({ y, m, d }, h, mi) => {
        const day = y + "-" + pad(m) + "-" + pad(d);
        expect(dateTimeWire("", d + "/" + m + "/" + y, pad(h) + ":" + pad(mi))).toBe(day + "T" + pad(h) + ":" + pad(mi));
        expect(dateTimeWire(day, "", "")).toBe(day + "T00:00");
        expect(dateTimeWire(day, "", "noon-ish")).toBe(day + "Tnoon-ish");
      }),
      { numRuns: 100 },
    );
  });
});

describe("a date that has to be in the past", () => {
  const NOW = new Date("2026-12-07T04:00:00Z"); // 12:00 in Singapore
  const shift = (days: number) => new Date(Date.UTC(2026, 11, 7 + days)).toISOString().slice(0, 10);
  it("warns exactly for days after today in Singapore, and never blocks or throws on text", () => {
    fc.assert(
      fc.property(fc.integer({ min: -4000, max: 4000 }), (days) => {
        expect(futureDateMessage(shift(days), NOW) !== null).toBe(days > 0);
      }),
      { numRuns: 200 },
    );
    fc.assert(fc.property(fc.string({ maxLength: 12 }), (text) => { futureDateMessage(text, NOW); }), { numRuns: 100 });
  });
  it("uses the Singapore day: late evening UTC is already tomorrow there", () => {
    const lateUtc = new Date("2026-12-07T17:00:00Z"); // 01:00 on the 8th in Singapore
    expect(futureDateMessage("2026-12-08", lateUtc)).toBeNull();
    expect(futureDateMessage("2026-12-09", lateUtc)).not.toBeNull();
  });
});
