import { describe, expect, it } from "vitest";
import { dateTimeWire } from "./date-time-wire";

describe("dateTimeWire", () => {
  it("posts nothing when both boxes are empty", () => {
    expect(dateTimeWire("", "", "")).toBe("");
  });
  it("posts the day at 00:00 when the time is blank, reading day first", () => {
    expect(dateTimeWire("", "01/12/2026", "")).toBe("2026-12-01T00:00");
    expect(dateTimeWire("2026-12-01", "", "  ")).toBe("2026-12-01T00:00");
  });
  it("posts the saved time of day when the time is blank on a form that keeps it", () => {
    expect(dateTimeWire("2026-12-01", "2026-12-01", "", "14:05")).toBe("2026-12-01T14:05");
    expect(dateTimeWire("", "02/12/2026", " ", "14:05")).toBe("2026-12-02T14:05");
    expect(dateTimeWire("2026-12-01", "2026-12-01", "9:30", "14:05")).toBe("2026-12-01T09:30");
  });
  it("posts day and 24-hour time, taking a calendar pick as the day", () => {
    expect(dateTimeWire("2026-12-01", "2026-12-01", "2.05pm")).toBe("2026-12-01T14:05");
    expect(dateTimeWire("", "1 Dec 2026", "9:30")).toBe("2026-12-01T09:30");
  });
  it("reads a short year in the typed date", () => {
    expect(dateTimeWire("", "1/12/26", "")).toBe("2026-12-01T00:00");
  });
  it("posts unreadable text as typed so the server refuses it", () => {
    expect(dateTimeWire("", "banana", "14:05")).toBe("banana 14:05");
    expect(dateTimeWire("2026-12-01", "", "noon")).toBe("2026-12-01Tnoon");
  });
});
