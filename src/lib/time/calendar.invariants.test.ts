import { afterEach, describe, expect, it } from "vitest";
import { addBusinessDays } from "@/lib/deadlines/add-business-days";
import { addCalendarDays } from "@/lib/deadlines/add-calendar-days";
import { addMonthsClamped } from "@/lib/deadlines/add-months-clamped";
import { addMonthsMonthEnd } from "@/lib/deadlines/add-months-month-end";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { daysBetween } from "@/lib/deadlines/days-between";
import { daysInMonth } from "@/lib/deadlines/days-in-month";
import { formatDateOnly } from "@/lib/deadlines/format-date-only";
import { isBusinessDay } from "@/lib/deadlines/is-business-day";
import { parseDateOnly } from "@/lib/deadlines/parse-date-only";
import { SG_PUBLIC_HOLIDAYS } from "@/lib/deadlines/sg-public-holidays";
import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { singaporeMidnight } from "@/lib/deadlines/singapore-midnight";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { toSgMidnight } from "@/lib/deadlines/to-sg-midnight";
import { toStoredDate } from "@/lib/deadlines/to-stored-date";
import { formatDate } from "@/lib/time/format-date";
import { formatDayKey } from "@/lib/time/format-day-key";
import { isRealDayKey } from "@/lib/time/is-real-day-key";
import { parseDateInput } from "@/lib/time/parse-date-input";

// Exhaustive checks over every calendar day from 2000-01-01 to 2100-12-31 (36,890 days): deadlines are only as right as this arithmetic.
const pad = (n: number, w = 2) => String(n).padStart(w, "0");
const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const DAYS: string[] = [];
for (let y = 2000; y <= 2100; y += 1) {
  for (let m = 1; m <= 12; m += 1) {
    for (let d = 1; d <= daysInMonth(y, m); d += 1) DAYS.push(y + "-" + pad(m) + "-" + pad(d));
  }
}
// Exhaustive loops record each mismatch here instead of calling expect millions of times; afterEach asserts the list is empty.
const bad: string[] = [];
let at = "";
function eq(got: unknown, want: unknown): void {
  if (got !== want && bad.length < 20) bad.push(at + ": got " + String(got) + ", want " + String(want));
}
afterEach(() => {
  at = "";
  expect(bad.splice(0)).toEqual([]);
});
const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

describe("every day from 2000 to 2100", { timeout: 60_000 }, () => {
  it("has 36,890 days and month lengths follow the Gregorian leap rule", () => {
    expect(DAYS.length).toBe(36890);
    for (let y = 2000; y <= 2100; y += 1) {
      for (let m = 1; m <= 12; m += 1) expect(daysInMonth(y, m)).toBe(m === 2 && leap(y) ? 29 : MONTH_LENGTHS[m - 1]);
    }
  });

  it("parseDateOnly and formatDateOnly are inverse", () => {
    for (const key of DAYS) expect(formatDateOnly(parseDateOnly(key))).toBe(key);
  });

  it("isRealDayKey agrees with parseDateOnly for every y-m-d with day 0 to 32 and month 0 to 13", () => {
    for (let y = 2000; y <= 2100; y += 1) {
      for (let m = 0; m <= 13; m += 1) {
        for (let d = 0; d <= 32; d += 1) {
          const key = y + "-" + pad(m) + "-" + pad(d);
          let parses = true;
          try {
            parseDateOnly(key);
          } catch {
            parses = false;
          }
          eq(isRealDayKey(key), parses);
          eq(parseDateInput(key), parses ? key : null);
          eq(parseDateInput(d + "/" + m + "/" + y), parses ? key : null);
          eq(parses, m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m));
        }
      }
    }
  });

  it("shiftDayKey and addCalendarDays agree, and shifting forward then back is the identity", () => {
    for (const key of DAYS) {
      at = key;
      for (const n of [1, 31]) {
        eq(addCalendarDays(key, n), shiftDayKey(key, n));
        eq(shiftDayKey(shiftDayKey(key, n), -n), key);
        eq(daysBetween(key, shiftDayKey(key, n)), n);
      }
    }
  });

  it("the next day is always later in text order, so day keys sort like dates", () => {
    for (let i = 1; i < DAYS.length; i += 1) {
      eq(DAYS[i - 1]! < DAYS[i]!, true);
      eq(shiftDayKey(DAYS[i - 1]!, 1), DAYS[i]);
    }
  });

  it("a stored date, Singapore midnight and the Singapore day key all name the same day", () => {
    for (const key of DAYS) {
      at = key;
      const stored = dayKeyToDbDate(key);
      eq(storedDayKey(stored), key);
      eq(singaporeDayKey(toSgMidnight(stored)), key);
      eq(singaporeDayKey(singaporeMidnight(key)), key);
      eq(toStoredDate(singaporeMidnight(key)).getTime(), stored.getTime());
      eq(formatDate(stored), formatDayKey(key));
    }
  });

  it("the last minute of a Singapore day is still that day, and one minute later is the next", () => {
    for (const key of DAYS) {
      at = key;
      const midnight = singaporeMidnight(key).getTime();
      eq(singaporeDayKey(new Date(midnight)), key);
      eq(singaporeDayKey(new Date(midnight - 60_000)), shiftDayKey(key, -1));
      eq(singaporeDayKey(new Date(midnight + 86_400_000 - 60_000)), key);
    }
  });

  it("formatDayKey writes a day the date box can read back to the same day", () => {
    for (const key of DAYS) {
      at = key;
      const text = formatDayKey(key);
      eq(/^\d{1,2} [A-Z][a-z]{2} \d{4}$/.test(text), true);
      eq(parseDateInput(text), key);
      eq(parseDateInput(key), key);
    }
  });

  it("the date box reads day first, in numeric forms too", () => {
    for (const key of DAYS) {
      at = key;
      const [y, m, d] = key.split("-").map(Number) as [number, number, number];
      eq(parseDateInput(d + "/" + m + "/" + y), key);
      eq(parseDateInput(pad(d) + "-" + pad(m) + "-" + y), key);
      eq(parseDateInput(pad(d) + "." + pad(m) + "." + y), key);
    }
  });
});

describe("dates that do not exist", () => {
  it("the date box refuses them and never rolls them over", () => {
    for (const text of ["30 Feb 2027", "29 Feb 2027", "31 Apr 2026", "0 Jan 2026", "32 Jan 2026", "1/13/2026", "1 constructor 2026", "1 Foo 2026", "1 Jan 26", ""]) {
      expect(parseDateInput(text)).toBeNull();
    }
    expect(parseDateInput("29 Feb 2028")).toBe("2028-02-29");
    expect(parseDateInput("29 Feb 2100")).toBeNull();
  });
});

describe("adding months", { timeout: 60_000 }, () => {
  it("lands on the same day number when the target month has it, otherwise on the last day, and never goes past the target month", () => {
    for (const key of DAYS) {
      at = key;
      const [y, m, d] = key.split("-").map(Number) as [number, number, number];
      for (const n of [-13, -1, 1, 12, 13]) {
        const index = y * 12 + (m - 1) + n;
        const targetYear = Math.floor(index / 12);
        const targetMonth = index - targetYear * 12 + 1;
        eq(addMonthsClamped(key, n), targetYear + "-" + pad(targetMonth) + "-" + pad(Math.min(d, daysInMonth(targetYear, targetMonth))));
      }
    }
  });

  it("is never earlier for a larger number of months, for every day of a common year (2027), a leap year (2028) and the 2100 non-leap century year", () => {
    for (const key of DAYS.filter((k) => k.startsWith("2027") || k.startsWith("2028") || k.startsWith("2100"))) {
      at = key;
      let previous = addMonthsClamped(key, -24);
      for (let n = -23; n <= 24; n += 1) {
        const next = addMonthsClamped(key, n);
        eq(next >= previous, true);
        previous = next;
      }
    }
  });

  it("a month-end source stays a month-end after addMonthsMonthEnd, and other days behave as addMonthsClamped", () => {
    for (const key of DAYS) {
      at = key;
      const [y, m, d] = key.split("-").map(Number) as [number, number, number];
      for (const n of [-3, 1, 3, 12]) {
        const moved = addMonthsMonthEnd(key, n);
        if (d === daysInMonth(y, m)) {
          const [ty, tm, td] = moved.split("-").map(Number) as [number, number, number];
          eq(td, daysInMonth(ty, tm));
        } else {
          eq(moved, addMonthsClamped(key, n));
        }
      }
    }
    expect(addMonthsMonthEnd("2026-09-30", 3)).toBe("2026-12-31");
    expect(addMonthsClamped("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonthsClamped("2028-01-31", 1)).toBe("2028-02-29");
  });
});

describe("Singapore public holidays and business days", () => {
  const dates = SG_PUBLIC_HOLIDAYS.map((h) => h.date);
  const holidays = new Set(dates);

  it("lists real, unique days in date order", () => {
    expect(new Set(dates).size).toBe(dates.length);
    expect([...dates].sort()).toEqual(dates);
    for (const date of dates) expect(isRealDayKey(date)).toBe(true);
  });

  it("an in-lieu day is never itself on a weekend", () => {
    for (const h of SG_PUBLIC_HOLIDAYS.filter((x) => x.name.includes("in lieu"))) {
      eq(isBusinessDay(h.date, new Set(), [0, 6]), true);
    }
  });

  it("every holiday is on a day that is not already a weekend, or has its in-lieu day listed right after", () => {
    for (const h of SG_PUBLIC_HOLIDAYS.filter((x) => !x.name.includes("in lieu"))) {
      const weekday = new Date(h.date + "T00:00:00Z").getUTCDay();
      if (weekday === 0) expect(holidays.has(shiftDayKey(h.date, 1)) || holidays.has(shiftDayKey(h.date, 2))).toBe(true);
    }
  });

  it("a business day is never a weekend or a holiday, for every day of 2026 and 2027", () => {
    for (const key of DAYS.filter((k) => k >= "2026-01-01" && k <= "2027-12-31")) {
      at = key;
      const weekday = new Date(key + "T00:00:00Z").getUTCDay();
      eq(isBusinessDay(key, holidays), weekday !== 0 && weekday !== 6 && !holidays.has(key));
    }
  });

  it("moving one business day forward lands on a later business day with none skipped, and back undoes it", () => {
    for (const key of DAYS.filter((k) => k >= "2026-01-01" && k <= "2027-12-31")) {
      at = key;
      const next = addBusinessDays(key, 1, holidays);
      eq(next > key && isBusinessDay(next, holidays), true);
      for (let between = shiftDayKey(key, 1); between < next; between = shiftDayKey(between, 1)) expect(isBusinessDay(between, holidays)).toBe(false);
      if (isBusinessDay(key, holidays)) expect(addBusinessDays(next, -1, holidays)).toBe(key);
    }
  });

  it("moving zero business days changes nothing, even from a holiday", () => {
    for (const key of dates) expect(addBusinessDays(key, 0, holidays)).toBe(key);
  });
});
