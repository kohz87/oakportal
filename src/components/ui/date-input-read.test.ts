import { describe, expect, it, vi } from "vitest";
import { parseDateInput } from "@/lib/time/parse-date-input";
import { readDateInput } from "./date-input-read";

describe("readDateInput", () => {
  it("reads full years and day-first forms as parseDateInput does", () => {
    expect(readDateInput("1 Dec 2026", 2026)).toBe("2026-12-01");
    expect(readDateInput("01/12/2026", 2026)).toBe("2026-12-01");
  });
  it("reads two-digit years at the end of the text", () => {
    expect(readDateInput("1/12/26", 2026)).toBe("2026-12-01");
    expect(readDateInput("28sep25", 2026)).toBe("2025-09-28");
    expect(readDateInput("28 Sept 25", 2026)).toBe("2025-09-28");
    expect(readDateInput("28sep2025", 2026)).toBe("2025-09-28");
    expect(readDateInput("12-01-26", 2026)).toBe("2026-01-12");
    expect(readDateInput("1 Dec 26", 2026)).toBe("2026-12-01");
  });
  it("leaves the shared rule unchanged: parseDateInput still refuses a two-digit year", () => {
    expect(parseDateInput("1 Dec 26")).toBeNull();
  });
  it("puts two-digit years in the 100 years ending 20 years after the current year", () => {
    expect(readDateInput("1/6/85", 2026)).toBe("1985-06-01");
    expect(readDateInput("1/6/46", 2026)).toBe("2046-06-01");
    expect(readDateInput("1/6/47", 2026)).toBe("1947-06-01");
    expect(readDateInput("1/6/00", 2026)).toBe("2000-06-01");
    expect(readDateInput("1/6/50", 2030)).toBe("2050-06-01");
    expect(readDateInput("1/6/51", 2030)).toBe("1951-06-01");
  });
  it("gives null for text that is not a real date, and never reads month first", () => {
    const unreadable = ["", "banana", "banana 26", "01/13/2026", "01/13/26", "30 Feb 26", "31/4/26", "1 Dec", "1 Dec 2", "1/12/226", "5 26", "2026-12-"];
    for (const text of unreadable) expect(readDateInput(text, 2026)).toBeNull();
  });
  it("reads today, or t for short, as Singapore's today, and no other word", () => {
    vi.useFakeTimers({ now: new Date("2026-12-22T16:30:00Z") }); // 00:30 on the 23rd in Singapore
    for (const text of ["today", "TODAY", " t ", "T"]) expect(readDateInput(text), text).toBe("2026-12-23");
    for (const text of ["to", "tod", "todays", "tt", "tomorrow"]) expect(readDateInput(text), text).toBeNull();
    vi.useRealTimers();
  });
});
