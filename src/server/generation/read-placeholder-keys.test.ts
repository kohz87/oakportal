import { describe, expect, it } from "vitest";
import { readPlaceholderKeys } from "./read-placeholder-keys";

describe("readPlaceholderKeys", () => {
  it("reads string and object entries and drops duplicates", () => {
    expect(readPlaceholderKeys(["company.name", { key: "company.uen" }, "company.name"])).toEqual([
      "company.name",
      "company.uen",
    ]);
  });

  it("returns nothing for stored values that are not a list", () => {
    expect(readPlaceholderKeys(null)).toEqual([]);
    expect(readPlaceholderKeys({ key: "x" })).toEqual([]);
  });
  it("leaves out an entry that names a repeating list", () => {
    expect(readPlaceholderKeys([{ key: "repeat.contacts.applicant", fieldKind: "repeaterName" }, { key: "custom.agm_date" }])).toEqual(["custom.agm_date"]);
  });
});
