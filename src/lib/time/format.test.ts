import { describe, expect, it } from "vitest";
import { daysBetween, formatDate, formatDateTime, formatMoneyCents } from "./format";
import { formatDateTimeSgt } from "./format-date-time-sgt";

describe("formatDate", () => {
  it("formats a date in Singapore time", () => {
    expect(formatDate(new Date("2026-11-25T04:00:00Z"))).toBe("25 Nov 2026");
  });

  it("does not pad the day", () => {
    expect(formatDate(new Date("2026-03-05T12:00:00Z"))).toBe("5 Mar 2026");
  });

  it("uses the Singapore date near midnight UTC", () => {
    // 18:30 UTC on 25 Nov is 02:30 on 26 Nov in Singapore.
    expect(formatDate(new Date("2026-11-25T18:30:00Z"))).toBe("26 Nov 2026");
  });
});

describe("formatDateTime", () => {
  it("formats a 24-hour datetime in Singapore time", () => {
    expect(formatDateTime(new Date("2026-11-25T03:24:00Z"))).toBe("25 Nov 2026, 11:24");
  });

  it("shows midnight as 00:00", () => {
    // 16:00 UTC on 24 Nov is 00:00 on 25 Nov in Singapore.
    expect(formatDateTime(new Date("2026-11-24T16:00:00Z"))).toBe("25 Nov 2026, 00:00");
  });

  it("uses the Singapore date and time near midnight UTC", () => {
    expect(formatDateTime(new Date("2026-11-25T18:30:00Z"))).toBe("26 Nov 2026, 02:30");
  });

  it("shows afternoon hours on the 24-hour clock", () => {
    // 07:05 UTC is 15:05 in Singapore.
    expect(formatDateTime(new Date("2026-06-01T07:05:00Z"))).toBe("1 Jun 2026, 15:05");
  });
});

describe("formatMoneyCents", () => {
  it("formats cents as SGD with thousands separators", () => {
    expect(formatMoneyCents(120000)).toBe("S$1,200.00");
  });

  it("formats negative amounts with the sign before the prefix", () => {
    expect(formatMoneyCents(-1250)).toBe("-S$12.50");
  });

  it("formats zero", () => {
    expect(formatMoneyCents(0)).toBe("S$0.00");
  });

  it("pads single-digit cents", () => {
    expect(formatMoneyCents(5)).toBe("S$0.05");
    expect(formatMoneyCents(99)).toBe("S$0.99");
  });

  it("groups large amounts", () => {
    expect(formatMoneyCents(123456789)).toBe("S$1,234,567.89");
    expect(formatMoneyCents(100000000)).toBe("S$1,000,000.00");
  });

  it("rounds fractional cents", () => {
    expect(formatMoneyCents(1250.4)).toBe("S$12.50");
  });

  it("prefixes other currencies with their code", () => {
    expect(formatMoneyCents(1250, "USD")).toBe("USD 12.50");
  });

  it("rejects non-finite amounts", () => {
    expect(() => formatMoneyCents(Number.NaN)).toThrow(RangeError);
  });
});

describe("daysBetween", () => {
  it("counts whole Singapore calendar days", () => {
    // 00:00 on 25 Nov to 23:59 on 1 Dec, Singapore time.
    const a = new Date("2026-11-24T16:00:00Z");
    const b = new Date("2026-12-01T15:59:00Z");
    expect(daysBetween(a, b)).toBe(6);
  });

  it("returns a negative count when b is earlier", () => {
    const a = new Date("2026-11-24T16:00:00Z");
    const b = new Date("2026-12-01T15:59:00Z");
    expect(daysBetween(b, a)).toBe(-6);
  });

  it("returns 0 for the same Singapore day", () => {
    expect(daysBetween(new Date("2026-11-25T01:00:00Z"), new Date("2026-11-25T10:00:00Z"))).toBe(0);
  });

  it("uses Singapore days, not UTC days, near midnight UTC", () => {
    // 23:30 UTC on 25 Nov is 07:30 on 26 Nov in Singapore; 00:30 UTC on 26 Nov is 08:30 the same day.
    const a = new Date("2026-11-25T23:30:00Z");
    const b = new Date("2026-11-26T00:30:00Z");
    expect(daysBetween(a, b)).toBe(0);
  });

  it("counts a day boundary crossed in Singapore time", () => {
    // 23:59 on 25 Nov to 00:01 on 26 Nov, Singapore time.
    const a = new Date("2026-11-25T15:59:00Z");
    const b = new Date("2026-11-25T16:01:00Z");
    expect(daysBetween(a, b)).toBe(1);
  });
});

describe("formatDateTimeSgt", () => {
  it("shows the Singapore day and time with the zone named", () => {
    expect(formatDateTimeSgt(new Date("2026-12-15T16:30:00Z"))).toBe("16 Dec 2026, 00:30 SGT");
  });
});
