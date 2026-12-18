import { describe, expect, it } from "vitest";
import { COMPANY_TABS, normalizeTab } from "./company-tabs";

describe("normalizeTab", () => {
  it("defaults to overview", () => {
    expect(normalizeTab(undefined)).toBe("overview");
    expect(normalizeTab("")).toBe("overview");
  });
  it("accepts the mockup tabs", () => {
    expect(normalizeTab("profile")).toBe("profile");
    expect(normalizeTab("billing")).toBe("billing");
  });
  it("has a Tasks tab after Company profile and before Contact details", () => {
    expect(normalizeTab("tasks")).toBe("tasks");
    expect(COMPANY_TABS.map((tab) => tab.value)).toEqual(["overview", "profile", "tasks", "contacts", "services", "screening", "documents", "signing", "billing", "activity"]);
  });
  it("maps history to activity and rejects unknown values", () => {
    expect(normalizeTab("history")).toBe("activity");
    expect(normalizeTab("<script>")).toBe("overview");
  });
});
