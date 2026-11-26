import { describe, expect, it } from "vitest";
import type { AccountDto } from "./to-account-dto";
import { buildAccountTree } from "./build-account-tree";

function acc(id: string, code: string, parentId: string | null, sortOrder = 0): AccountDto {
  return {
    id,
    companyId: null,
    code,
    name: "Account " + code,
    description: null,
    accountType: "ASSET",
    status: "ACTIVE",
    parentId,
    sortOrder,
    isSystem: false,
    isHeader: false,
    isTaxApplicable: true,
  };
}

describe("buildAccountTree", () => {
  it("nests children under parents with depth and sorts siblings by sortOrder then code", () => {
    const tree = buildAccountTree([
      acc("c2", "1020", "h", 2),
      acc("h", "1000", null),
      acc("c1", "1010", "h", 1),
      acc("gc", "1011", "c1"),
    ]);
    expect(tree.map((n) => n.code)).toEqual(["1000"]);
    const [head] = tree;
    expect(head.depth).toBe(0);
    expect(head.children.map((n) => n.code)).toEqual(["1010", "1020"]);
    expect(head.children[0].children[0]).toMatchObject({ code: "1011", depth: 2 });
  });

  it("shows an account whose parent is missing at the top", () => {
    const tree = buildAccountTree([acc("x", "1500", "not-in-list")]);
    expect(tree).toHaveLength(1);
    expect(tree[0]).toMatchObject({ code: "1500", depth: 0 });
  });
});
