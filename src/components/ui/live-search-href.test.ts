import { describe, expect, it } from "vitest";
import { liveSearchHref } from "./live-search-href";

describe("liveSearchHref", () => {
  it("sets the search text and keeps other parameters", () => {
    expect(liveSearchHref("/tasks", "?status=OPEN", "q", " acme ")).toBe("/tasks?status=OPEN&q=acme");
  });
  it("drops the page when the search changes", () => {
    expect(liveSearchHref("/contacts", "q=ab&page=3&type=CORPORATE", "q", "abc")).toBe("/contacts?q=abc&type=CORPORATE");
  });
  it("removes the search when it is cleared, leaving the other filters", () => {
    expect(liveSearchHref("/contacts", "q=zz&type=CORPORATE", "q", "")).toBe("/contacts?type=CORPORATE");
    expect(liveSearchHref("/contacts", "q=zz", "q", "  ")).toBe("/contacts");
  });
});
