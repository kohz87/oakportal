import { describe, expect, it } from "vitest";
import type { AccountDto } from "@/server/coa/to-account-dto";
import { groupAccountsByType } from "./group-accounts";

function acc(id: string, code: string, accountType: AccountDto["accountType"], parentId: string | null = null): AccountDto {
  return {
    id,
    companyId: null,
    code,
    name: "Account " + code,
    description: null,
    accountType,
    status: "ACTIVE",
    parentId,
    sortOrder: 0,
    isSystem: true,
    isHeader: false,
    isTaxApplicable: true,
  };
}

describe("groupAccountsByType", () => {
  it("returns every type in chart order with its counts and nested roots", () => {
    const groups = groupAccountsByType([
      acc("e", "4000", "REVENUE"),
      acc("a", "1000", "ASSET"),
      acc("b", "1010", "ASSET", "a"),
    ]);
    expect(groups.map((g) => g.type)).toEqual(["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"]);
    expect(groups.map((g) => g.count)).toEqual([2, 0, 0, 1, 0]);
    expect(groups[0].roots).toHaveLength(1);
    expect(groups[0].roots[0].children[0].code).toBe("1010");
    expect(groups[0].label).toBe("Asset");
  });
});
