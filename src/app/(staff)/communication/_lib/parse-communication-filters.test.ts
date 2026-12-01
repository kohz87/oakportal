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

  it("reads a channel written as plain words, and the old code form", () => {
    expect(parseCommunicationFilters({ channel: "email" })).toEqual({ channel: "EMAIL_CHANNEL" });
    expect(parseCommunicationFilters({ channel: "portal-message" })).toEqual({ channel: "PORTAL_MESSAGE_CHANNEL" });
    expect(parseCommunicationFilters({ channel: "EMAIL_CHANNEL" })).toEqual({ channel: "EMAIL_CHANNEL" });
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
