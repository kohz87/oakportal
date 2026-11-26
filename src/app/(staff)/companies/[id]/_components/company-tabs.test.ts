import { describe, expect, it } from "vitest";
import { normalizeTab } from "./company-tabs";

describe("normalizeTab", () => {
  it("defaults to overview", () => {
    expect(normalizeTab(undefined)).toBe("overview");
    expect(normalizeTab("")).toBe("overview");
  });
  it("accepts the mockup tabs", () => {
    expect(normalizeTab("profile")).toBe("profile");
    expect(normalizeTab("billing")).toBe("billing");
  });
  it("maps history to activity and rejects unknown values", () => {
    expect(normalizeTab("history")).toBe("activity");
    expect(normalizeTab("<script>")).toBe("overview");
  });
});
