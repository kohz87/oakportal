import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { documentYearEnd } from "./document-year-end";

const date = (key: string, label = key) => ({ key, label, type: "date" as const });

const labels = fc.constantFrom("Meeting date", "First financial year end", "Financial period ended", "FY ended", "Last YA", "Period", "Accounts made up to", "Notice period", "Venue");
const question = fc.record({ label: labels, type: fc.constantFrom("date" as const, "text" as const, "number" as const, "choice" as const), named: fc.boolean(), answer: fc.constantFrom("", "soon", "2024-12-31", "31 Dec 2025", "2025") });

describe("documentYearEnd", () => {
  it("reads the document's own year end, by key or label, however it was typed", () => {
    expect(documentYearEnd([date("custom.financial_year_end")], { "custom.financial_year_end": "31 Dec 2025" })).toBe("2025-12-31");
    expect(documentYearEnd([date("year.end")], { "year.end": "2025-06-30" })).toBe("2025-06-30");
    expect(documentYearEnd([date("custom.d1", "Year ended")], { "custom.d1": "2025-06-30" })).toBe("2025-06-30");
    expect(documentYearEnd([date("custom.financialYearEnd")], { "custom.financialYearEnd": "2025-06-30" })).toBe("2025-06-30");
  });

  it("is undefined when the document asks for no year end", () => {
    expect(documentYearEnd([date("meeting.date"), date("incorporation.date"), date("custom.notice_period"), date("custom.birth_year"), { key: "year.end", label: "Year end", type: "boolean" }], {})).toBeUndefined();
  });

  it("is null when the answer is blank or unreadable, or two answers disagree", () => {
    expect(documentYearEnd([date("year.end")], {})).toBeNull();
    expect(documentYearEnd([date("year.end")], { "year.end": "soon" })).toBeNull();
    expect(documentYearEnd([date("year.end"), date("custom.fye")], { "year.end": "2025-12-31", "custom.fye": "2024-12-31" })).toBeNull();
    expect(documentYearEnd([date("year.end"), date("custom.fye")], { "year.end": "2025-12-31", "custom.fye": "31 Dec 2025" })).toBe("2025-12-31");
  });

  // Regression: such a question was not recognised, and the fees of the latest year were printed.
  it("is null, not the latest year, when a question only looks like a year or a period", () => {
    for (const label of ["First financial year end", "Financial period ended", "FY ended", "FY2025", "Year of assessment", "Accounts made up to", "Balance sheet date"]) {
      expect(documentYearEnd([date("custom.q", label)], { "custom.q": "2025-12-31" }), label).toBeNull();
    }
    expect(documentYearEnd([{ key: "custom.fy", label: "FY", type: "number" }], { "custom.fy": "2025" })).toBeNull();
  });

  it("goes by the question the template names, whatever else it asks", () => {
    const named = { ...date("custom.q", "Period closing"), documentYear: true as const };
    expect(documentYearEnd([date("year.end"), named], { "year.end": "2024-12-31", "custom.q": "2025-06-30" })).toBe("2025-06-30");
    expect(documentYearEnd([date("year.end"), named], { "year.end": "2024-12-31" })).toBeNull();
  });

  it("for any questions: a year is only ever one that was typed under a named or a year end question, and none is assumed while one looks like a year", () => {
    fc.assert(fc.property(fc.array(question, { maxLength: 5 }), (questions) => {
      const specs = questions.map(({ label, type, named }, index) => ({ key: "custom.q" + index, label, type, ...(named ? { documentYear: true as const } : {}) }));
      const values = Object.fromEntries(questions.map(({ answer }, index) => ["custom.q" + index, answer]));
      const year = documentYearEnd(specs, values);
      const named = questions.filter((one) => one.named);
      if (named.length > 0) {
        const dates = new Set(named.map(({ answer }) => new Map([["2024-12-31", "2024-12-31"], ["31 Dec 2025", "2025-12-31"]]).get(answer) ?? null));
        expect(year).toBe(dates.size === 1 ? [...dates][0] : null);
      } else expect(year).toBe(questions.every(({ label }) => ["Meeting date", "Notice period", "Venue"].includes(label)) ? undefined : null);
    }), { numRuns: 500 });
  });
});
