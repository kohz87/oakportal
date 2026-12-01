import { describe, expect, it } from "vitest";
import type { AccountDto } from "@/server/coa/to-account-dto";
import { filterAccountsBySearch } from "./filter-accounts-by-search";

const account = (id: string, code: string, name: string, parentId: string | null = null): AccountDto => ({
  id, companyId: null, code, name, description: null, accountType: "ASSET", status: "ACTIVE", parentId, sortOrder: 0, isSystem: false, isHeader: false, isTaxApplicable: true,
});
const chart = [account("a", "1000", "Assets"), account("b", "1100", "Cash and cash equivalents", "a"), account("c", "1120", "Bank accounts", "b"), account("d", "2000", "Liabilities")];

describe("filterAccountsBySearch", () => {
  it("keeps a match with the parents above it", () => {
    expect(filterAccountsBySearch(chart, "bank").map((row) => row.id)).toEqual(["a", "b", "c"]);
  });
  it("keeps everything under a matching heading", () => {
    expect(filterAccountsBySearch(chart, "cash and").map((row) => row.id)).toEqual(["a", "b", "c"]);
    expect(filterAccountsBySearch(chart, "assets").map((row) => row.id)).toEqual(["a", "b", "c"]);
  });
  it("matches on the code, ignoring case and spaces around the text", () => {
    expect(filterAccountsBySearch(chart, " 2000 ").map((row) => row.id)).toEqual(["d"]);
    expect(filterAccountsBySearch(chart, "LIABIL").map((row) => row.id)).toEqual(["d"]);
  });
  it("gives every account for blank text and none for no match", () => {
    expect(filterAccountsBySearch(chart, "")).toHaveLength(4);
    expect(filterAccountsBySearch(chart, "zzz")).toEqual([]);
  });
});
