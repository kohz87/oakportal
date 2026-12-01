import { describe, expect, it } from "vitest";
import type { AccountDto } from "@/server/coa/to-account-dto";
import { accountViewPairs } from "./account-view-pairs";

const heading: AccountDto = {
  id: "a1", companyId: null, code: "1000", name: "Current assets", description: null, accountType: "ASSET", status: "ACTIVE",
  parentId: null, sortOrder: 10, isSystem: true, isHeader: true, isTaxApplicable: false,
};
const child: AccountDto = { ...heading, id: "a2", code: "1010", name: "Bank", parentId: "a1", isSystem: false, isHeader: false, isTaxApplicable: true, description: "Main account", status: "INACTIVE" };

function valueOf(pairs: ReturnType<typeof accountViewPairs>, label: string): unknown {
  return pairs.find(([key]) => key === label)?.[1];
}

describe("accountViewPairs", () => {
  it("describes a system heading in plain words", () => {
    const pairs = accountViewPairs(heading, [heading, child]);
    expect(valueOf(pairs, "Parent")).toBe("No parent (top level)");
    expect(valueOf(pairs, "Kind")).toBe("Heading only (no postings)");
    expect(valueOf(pairs, "Tax applicable")).toBe("No");
    expect(valueOf(pairs, "Account kind")).toBe("System account");
    expect(valueOf(pairs, "Description")).toBe("None");
  });

  it("names the parent and shows status and description for an own account", () => {
    const pairs = accountViewPairs(child, [heading, child]);
    expect(valueOf(pairs, "Parent")).toBe("1000 Current assets");
    expect(valueOf(pairs, "Status")).toBe("Inactive");
    expect(valueOf(pairs, "Description")).toBe("Main account");
    expect(valueOf(pairs, "Account kind")).toBe("Your own account");
  });
});
