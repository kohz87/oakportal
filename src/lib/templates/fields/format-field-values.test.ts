import { describe, expect, it } from "vitest";
import type { FieldSpec } from "./field-spec";
import { formatFieldValues } from "./format-field-values";

const SPECS: FieldSpec[] = [
  { key: "custom.agm_date", label: "AGM date", type: "date", choices: [], source: "stored" },
  { key: "custom.issue_price", label: "Issue price", type: "currency", choices: [], source: "inferred" },
];

describe("formatFieldValues", () => {
  it("formats the keys that have a spec and fills dates", () => {
    const result = formatFieldValues({ "custom.agm_date": "2027-03-15", "custom.issue_price": "1000" }, SPECS);
    expect(result.values).toEqual({ "custom.agm_date": "15 Mar 2027", "custom.issue_price": "1,000.00" });
    expect(result.dates).toEqual({ "custom.agm_date": "2027-03-15" });
  });

  it("passes unknown keys through untouched", () => {
    const result = formatFieldValues({ "custom.venue": "Hall 2" }, SPECS);
    expect(result.values).toEqual({ "custom.venue": "Hall 2" });
    expect(result.dates).toEqual({});
  });

  it("keeps a blank blank", () => {
    const result = formatFieldValues({ "custom.agm_date": "" }, SPECS);
    expect(result.values["custom.agm_date"]).toBe("");
    expect(result.dates).toEqual({});
  });

  it("prints the date of signing in the same letters however it was typed, and only as an effective date", () => {
    const typed = " The Date Of SIGNING ";
    expect(formatFieldValues({ "agreement.effectiveDate": typed, "custom.venue": typed }, []).values).toEqual({ "agreement.effectiveDate": "the date of signing", "custom.venue": typed });
  });

  it("groups a number only when its key counts something", () => {
    const specs = ["custom.year", "custom.new_shares", "custom.page_count"].map((key) => ({ key, label: key, type: "number" as const, choices: [], source: "stored" as const }));
    const result = formatFieldValues({ "custom.year": "2026", "custom.new_shares": "12000", "custom.page_count": "1500" }, specs);
    expect(result.values).toEqual({ "custom.year": "2026", "custom.new_shares": "12,000", "custom.page_count": "1,500" });
  });
});
