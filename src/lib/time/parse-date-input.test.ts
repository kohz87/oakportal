import { describe, expect, it } from "vitest";
import { parseDateInput } from "./parse-date-input";
import { parseTimeInput } from "./parse-time-input";

describe("parseDateInput", () => {
  it("reads the app format and day-first numbers as the same day", () => {
    for (const text of ["1 Dec 2026", "01 Dec 2026", "1 December 2026", "1 dec 2026", "1/12/2026", "01/12/2026", "1-12-2026", "1.12.2026", "1-Dec-2026", "1 Dec, 2026", "2026-12-01", "1st Dec 2026"]) {
      expect(parseDateInput(text), text).toBe("2026-12-01");
    }
  });
  it("is day first, never month first", () => {
    expect(parseDateInput("12/01/2026")).toBe("2026-01-12");
    expect(parseDateInput("13/01/2026")).toBe("2026-01-13");
    expect(parseDateInput("01/13/2026")).toBeNull();
  });
  it("rejects text that is not a real date or has no four-digit year", () => {
    for (const text of ["", "not a date", "30 Feb 2026", "31/04/2026", "1 Dec", "1 Dec 26", "1/12/26", "0 Dec 2026", "1 Foo 2026", "2026-13-01"]) {
      expect(parseDateInput(text), text).toBeNull();
    }
  });
});

describe("parseTimeInput", () => {
  it("returns 24-hour HH:mm", () => {
    expect(parseTimeInput("14:05")).toBe("14:05");
    expect(parseTimeInput("9:30")).toBe("09:30");
    expect(parseTimeInput("0930")).toBe("09:30");
    expect(parseTimeInput("2.05pm")).toBe("14:05");
    expect(parseTimeInput("12am")).toBe("00:00");
    expect(parseTimeInput("12pm")).toBe("12:00");
  });
  it("rejects impossible times", () => {
    for (const text of ["", "25:00", "9:75", "13pm", "noon", "0am"]) expect(parseTimeInput(text), text).toBeNull();
  });
});
