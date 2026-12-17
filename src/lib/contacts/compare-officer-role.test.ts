import { describe, expect, it } from "vitest";
import { compareOfficerRole } from "./compare-officer-role";

describe("compareOfficerRole", () => {
  it("orders the usual officer order: Director, Managing director, CEO", () => {
    expect(["CEO", "MANAGING_DIRECTOR", "DIRECTOR"].sort(compareOfficerRole)).toEqual(["DIRECTOR", "MANAGING_DIRECTOR", "CEO"]);
  });

  it("puts a Secretary before a CEO", () => {
    expect(compareOfficerRole("SECRETARY", "CEO")).toBeLessThan(0);
    expect(compareOfficerRole("CEO", "SECRETARY")).toBeGreaterThan(0);
  });

  it("gives equal roles 0 and puts an unknown role last", () => {
    expect(compareOfficerRole("CFO", "CFO")).toBe(0);
    expect(compareOfficerRole("SOMETHING_NEW", "AUDITOR")).toBeGreaterThan(0);
  });
});
