import { describe, expect, it } from "vitest";
import { readTimeZoneAnswer } from "./read-time-zone-answer";

describe("readTimeZoneAnswer", () => {
  it("reads Oakcloud's object", () => {
    expect(readTimeZoneAnswer({ time: "14:30", timezone: "Asia/Tokyo" })).toEqual({ time: "14:30", zone: "Asia/Tokyo" });
  });

  it("reads the joined text", () => {
    expect(readTimeZoneAnswer("14:30 Asia/Singapore")).toEqual({ time: "14:30", zone: "Asia/Singapore" });
  });

  it("gives the default zone when the text has none", () => {
    expect(readTimeZoneAnswer("14:30")).toEqual({ time: "14:30", zone: "Asia/Singapore" });
  });

  it("keeps a time the parser could not read, so it can be shown", () => {
    expect(readTimeZoneAnswer("2:30 pm Asia/Tokyo")).toEqual({ time: "2:30 pm", zone: "Asia/Tokyo" });
  });

  it("reads null and arrays as blank", () => {
    expect(readTimeZoneAnswer(null)).toEqual({ time: "", zone: "Asia/Singapore" });
    expect(readTimeZoneAnswer(["14:30"])).toEqual({ time: "", zone: "Asia/Singapore" });
  });

  it("gives a blank time for a blank time, with the zone kept", () => {
    expect(readTimeZoneAnswer({ time: "", timezone: "UTC" })).toEqual({ time: "", zone: "UTC" });
  });
});
