import { describe, expect, it } from "vitest";
import { isTimeKey } from "./is-time-key";
import { timeKeyProblem } from "./time-key-problem";

describe("isTimeKey", () => {
  it("is true for keys that ask for a time of day", () => {
    for (const key of ["custom.agm_time", "meeting.time", "startTime", "time"]) expect(isTimeKey(key)).toBe(true);
  });
  it("is false for other keys", () => {
    for (const key of ["custom.venue", "meeting.date", "sometimes", "timeline", "custom.timeline", "company.name", "custom.agm_date"]) expect(isTimeKey(key)).toBe(false);
  });
});

describe("timeKeyProblem", () => {
  it("accepts real times and blank values in a time box", () => {
    for (const value of ["14:00", "10:30am", "10.00 a.m.", "2.30 p.m.", "1400 hrs", "", "  "]) expect(timeKeyProblem("custom.agm_time", value)).toBeNull();
  });
  it("refuses text that is not a time in a time box", () => {
    expect(timeKeyProblem("custom.agm_time", "abc")).toBe("Enter a time like 14:30 or 2:30pm.");
    expect(timeKeyProblem("meeting.time", "25:00")).not.toBeNull();
  });
  it("never judges a box that is not a time box", () => {
    expect(timeKeyProblem("custom.venue", "abc")).toBeNull();
  });
});
