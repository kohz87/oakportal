import { describe, expect, it } from "vitest";
import { documentYearEnd } from "./document-year-end";

const date = (key: string, label = key) => ({ key, label, type: "date" as const });

describe("documentYearEnd", () => {
  it("reads the document's own year end, by key or label, however it was typed", () => {
    expect(documentYearEnd([date("custom.financial_year_end")], { "custom.financial_year_end": "31 Dec 2025" })).toBe("2025-12-31");
    expect(documentYearEnd([date("year.end")], { "year.end": "2025-06-30" })).toBe("2025-06-30");
    expect(documentYearEnd([date("custom.d1", "Year ended")], { "custom.d1": "2025-06-30" })).toBe("2025-06-30");
    expect(documentYearEnd([date("custom.financialYearEnd")], { "custom.financialYearEnd": "2025-06-30" })).toBe("2025-06-30");
  });

  it("is undefined when the document asks for no year end", () => {
    expect(documentYearEnd([date("meeting.date"), date("custom.first_financial_year_end"), { key: "year.end", label: "Year end", type: "boolean" }], {})).toBeUndefined();
  });

  it("is null when the answer is blank or unreadable, or two answers disagree", () => {
    expect(documentYearEnd([date("year.end")], {})).toBeNull();
    expect(documentYearEnd([date("year.end")], { "year.end": "soon" })).toBeNull();
    expect(documentYearEnd([date("year.end"), date("custom.fye")], { "year.end": "2025-12-31", "custom.fye": "2024-12-31" })).toBeNull();
    expect(documentYearEnd([date("year.end"), date("custom.fye")], { "year.end": "2025-12-31", "custom.fye": "31 Dec 2025" })).toBe("2025-12-31");
  });
});
