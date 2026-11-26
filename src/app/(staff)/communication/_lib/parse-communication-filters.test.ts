import { describe, expect, it } from "vitest";
import { parseCommunicationFilters } from "./parse-communication-filters";

describe("parseCommunicationFilters", () => {
  it("keeps valid values and trims the company id", () => {
    expect(parseCommunicationFilters({ company: " co_1 ", channel: "CALL", direction: "INBOUND" })).toEqual({
      companyId: "co_1",
      channel: "CALL",
      direction: "INBOUND",
    });
  });

  it("drops unknown channels, directions and empty companies", () => {
    expect(parseCommunicationFilters({ company: "   ", channel: "FAX", direction: "SIDEWAYS" })).toEqual({});
  });

  it("takes the first value when a parameter repeats", () => {
    expect(parseCommunicationFilters({ channel: ["NOTE", "CALL"] })).toEqual({ channel: "NOTE" });
  });

  it("returns nothing when no parameters are given", () => {
    expect(parseCommunicationFilters({})).toEqual({});
  });
});
