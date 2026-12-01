import { describe, expect, it } from "vitest";
import type { ServiceFamilyDto } from "@/server/catalog/to-service-family-dto";
import { filterFamiliesBySearch } from "./filter-families-by-search";

const family = (name: string, variantNames: string[], code = name.slice(0, 3).toUpperCase()) =>
  ({ id: name, code, name, description: null, variants: variantNames.map((v) => ({ id: v, code: "V-" + v, name: v })) }) as unknown as ServiceFamilyDto;

describe("filterFamiliesBySearch", () => {
  const all = [family("Accounting", ["Monthly bookkeeping"]), family("Secretarial", ["Annual return filing"])];
  it("keeps every family for an empty search", () => {
    expect(filterFamiliesBySearch(all, "  ")).toHaveLength(2);
  });
  it("matches a family name or a variant name, ignoring case", () => {
    expect(filterFamiliesBySearch(all, "SECRET").map((f) => f.name)).toEqual(["Secretarial"]);
    expect(filterFamiliesBySearch(all, "bookkeeping").map((f) => f.name)).toEqual(["Accounting"]);
  });
  it("returns nothing when nothing matches", () => {
    expect(filterFamiliesBySearch(all, "zzz")).toEqual([]);
  });
});
