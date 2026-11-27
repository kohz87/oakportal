import { describe, expect, it } from "vitest";
import { readBulkCompanyIds } from "./read-bulk-company-ids";

describe("readBulkCompanyIds", () => {
  it("reads every ticked id and drops blanks", () => {
    const form = new FormData();
    form.append("ids", "c1");
    form.append("ids", " ");
    form.append("ids", "c2");
    expect(readBulkCompanyIds(form)).toEqual(["c1", "c2"]);
  });

  it("returns an empty list when nothing is ticked", () => {
    expect(readBulkCompanyIds(new FormData())).toEqual([]);
  });
});
