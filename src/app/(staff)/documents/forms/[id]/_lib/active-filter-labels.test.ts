import type { ResponseFilter } from "@/server/forms/responses/response-filter";
import { describe, expect, it } from "vitest";
import { activeFilterLabels } from "./active-filter-labels";
import { filterDateText } from "./filter-date-text";

const NONE: ResponseFilter = { status: "all", q: "", tags: [], notTags: [], from: null, to: null };

describe("activeFilterLabels", () => {
  it("names each filter that is on", () => {
    expect(activeFilterLabels({ ...NONE })).toEqual([]);
    expect(activeFilterLabels({ ...NONE, status: "reviewed", tags: ["VIP"], notTags: ["Spam"], from: "2026-12-01", to: "2026-12-10" })).toEqual([
      "the status “Reviewed”",
      "the tag “VIP”",
      "no tag “Spam”",
      "the dates 1 Dec 2026 to 10 Dec 2026",
    ]);
  });
});

describe("filterDateText", () => {
  it("reads day first, and leaves a bad value alone", () => {
    expect(filterDateText("2026-12-01")).toBe("1 Dec 2026");
    expect(filterDateText("soon")).toBe("soon");
  });
});
