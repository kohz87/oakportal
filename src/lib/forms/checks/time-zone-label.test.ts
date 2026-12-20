import { describe, expect, it } from "vitest";
import { timeZoneLabel } from "./time-zone-label";

describe("timeZoneLabel", () => {
  it("shows the city in plain words", () => {
    expect(timeZoneLabel("Asia/Kuala_Lumpur")).toBe("Kuala Lumpur");
    expect(timeZoneLabel("America/New_York")).toBe("New York");
    expect(timeZoneLabel("Asia/Singapore")).toBe("Singapore");
    expect(timeZoneLabel("UTC")).toBe("UTC");
    expect(timeZoneLabel("Mars/Base")).toBe("Mars/Base");
  });
});
