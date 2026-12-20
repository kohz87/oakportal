import { describe, expect, it } from "vitest";
import { checkTimeZone } from "./check-time-zone";

describe("checkTimeZone", () => {
  it("accepts a time and a known zone", () => {
    expect(checkTimeZone("14:30 Asia/Singapore")).toBeNull();
    expect(checkTimeZone("09:05 America/New_York")).toBeNull();
  });

  it("refuses an hour of 24 or a time that is text", () => {
    expect(checkTimeZone("24:00 UTC")).toBe("Enter a time, for example 2:30 pm.");
    expect(checkTimeZone("abc")).toBe("Enter a time, for example 2:30 pm.");
  });

  it("refuses a zone the runtime does not know", () => {
    expect(checkTimeZone("14:30 Mars/Base")).toBe("Choose a time zone from the list.");
  });

  it("accepts a time with no zone (the default applies)", () => {
    expect(checkTimeZone("14:30")).toBeNull();
  });

  it("passes blank text", () => {
    expect(checkTimeZone("")).toBeNull();
  });
});
