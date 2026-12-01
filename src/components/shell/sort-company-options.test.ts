import { describe, expect, it } from "vitest";
import { sortCompanyOptions } from "./sort-company-options";

describe("sortCompanyOptions", () => {
  it("lists companies A to Z, ignoring capitals, without changing the input", () => {
    const input = [
      { id: "3", name: "zebra Holdings" },
      { id: "1", name: "Apex Pte. Ltd." },
      { id: "2", name: "banyan Trading" },
    ];
    expect(sortCompanyOptions(input).map((company) => company.name)).toEqual(["Apex Pte. Ltd.", "banyan Trading", "zebra Holdings"]);
    expect(input[0]?.id).toBe("3");
  });
  it("keeps two companies with the same name in a steady order", () => {
    expect(sortCompanyOptions([{ id: "b", name: "Same" }, { id: "a", name: "Same" }]).map((company) => company.id)).toEqual(["a", "b"]);
  });
});
