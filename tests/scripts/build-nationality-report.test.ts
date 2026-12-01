import { describe, expect, it } from "vitest";
import { buildNationalityReport } from "../../scripts/contacts/lib/build-nationality-report";
import { parseNationalityArgs } from "../../scripts/contacts/lib/parse-nationality-args";

describe("buildNationalityReport", () => {
  const report = buildNationalityReport([
    { id: "a", nationality: "Singaporean" },
    { id: "b", nationality: "Singapore" },
    { id: "c", nationality: "Singapore Citizen" },
    { id: "d", nationality: "Atlantean" },
    { id: "e", nationality: null },
    { id: "f", nationality: "  " },
  ]);
  it("lists each contact that would change, with the country", () => {
    expect(report.changes).toEqual([
      { contactId: "a", from: "Singaporean", to: "Singapore" },
      { contactId: "c", from: "Singapore Citizen", to: "Singapore" },
    ]);
    expect(report.mapping).toEqual(expect.arrayContaining([{ from: "Singaporean", to: "Singapore", count: 1 }]));
  });
  it("counts what is already a country, what is blank and what matches nothing", () => {
    expect(report.alreadyCountries).toBe(1);
    expect(report.blank).toBe(2);
    expect(report.unmapped).toEqual([{ text: "Atlantean", count: 1, contactIds: ["d"] }]);
    expect(report.mode).toBe("dry-run");
  });
});

describe("parseNationalityArgs", () => {
  it("needs --out and refuses --apply", () => {
    expect(parseNationalityArgs(["--out", "report.json"])).toEqual({ out: "report.json", workspaceId: undefined });
    expect(() => parseNationalityArgs([])).toThrow("--out");
    expect(() => parseNationalityArgs(["--out", "r.json", "--apply"])).toThrow("Unknown argument");
  });
});
