import { describe, expect, it } from "vitest";
import { timeZoneAnswerText } from "./time-zone-answer-text";

describe("timeZoneAnswerText", () => {
  it("prints the object as a 12-hour time and its zone", () => {
    expect(timeZoneAnswerText({ time: "14:30", timezone: "Asia/Singapore" })).toBe("2:30 pm, Singapore");
  });

  it("prints the joined text the same way", () => {
    expect(timeZoneAnswerText("14:30 Asia/Singapore")).toBe("2:30 pm, Singapore");
  });

  it("shows an unknown zone as it was stored", () => {
    expect(timeZoneAnswerText({ time: "14:30", timezone: "Mars/Base" })).toBe("2:30 pm, Mars/Base");
  });

  it("is empty when there is no time", () => {
    expect(timeZoneAnswerText({ time: "", timezone: "UTC" })).toBe("");
  });
});
