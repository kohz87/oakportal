import { describe, expect, it } from "vitest";
import { parseDeadlineSearch } from "./parse-deadline-search";

describe("parseDeadlineSearch", () => {
  it("defaults to the matrix view on page 1", () => {
    expect(parseDeadlineSearch({})).toEqual({ view: "matrix", page: 1 });
  });

  it("drops unknown views and statuses", () => {
    const search = parseDeadlineSearch({ view: "gantt", status: "DROPPED" });
    expect(search.view).toBe("matrix");
    expect(search.status).toBeUndefined();
  });

  it("keeps valid day keys and drops a range that runs backwards", () => {
    expect(parseDeadlineSearch({ from: "2026-11-01", to: "2026-11-30" })).toMatchObject({ from: "2026-11-01", to: "2026-11-30" });
    expect(parseDeadlineSearch({ from: "2026-12-01", to: "2026-11-30" })).toMatchObject({
      from: undefined,
      to: undefined,
      reversedRange: { from: "2026-12-01", to: "2026-11-30" },
    });
    expect(parseDeadlineSearch({ from: "2026-11-01", to: "2026-11-30" }).reversedRange).toBeUndefined();
    expect(parseDeadlineSearch({ from: "01/11/2026" })).toMatchObject({ from: undefined });
  });

  it("reads the first value of a repeated param and clamps the page", () => {
    expect(parseDeadlineSearch({ companyId: ["c1", "c2"], page: "0" })).toMatchObject({ companyId: "c1", page: 1 });
    expect(parseDeadlineSearch({ page: "3" }).page).toBe(3);
  });
});
