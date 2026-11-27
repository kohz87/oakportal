import { describe, expect, it } from "vitest";
import type { AccountDto } from "@/server/coa/to-account-dto";
import { groupAccountsByHeading } from "./group-accounts";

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

describe("groupAccountsByHeading", () => {
  it("returns one group per top-level account in code order, with the accounts nested under it", () => {
    const groups = groupAccountsByHeading([
      acc("e", "4000", "REVENUE"),
      acc("a", "1000", "ASSET"),
      acc("b", "1010", "ASSET", "a"),
      acc("c", "1011", "ASSET", "b"),
    ]);
    expect(groups.map((g) => g.root.code)).toEqual(["1000", "4000"]);
    expect(groups.map((g) => g.count)).toEqual([2, 0]);
    expect(groups[0].children.map((node) => node.code)).toEqual(["1010", "1011"]);
    expect(groups[0].children.map((node) => node.depth)).toEqual([1, 2]);
  });
});
