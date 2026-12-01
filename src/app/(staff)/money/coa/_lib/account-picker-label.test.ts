import { describe, expect, it } from "vitest";
import type { AccountDto } from "@/server/coa/to-account-dto";
import { accountPickerLabel } from "./account-picker-label";

const base: AccountDto = { id: "a", companyId: null, code: "1120", name: "Bank accounts", description: null, accountType: "ASSET", status: "ACTIVE", parentId: null, sortOrder: 0, isSystem: false, isHeader: false, isTaxApplicable: true };

describe("accountPickerLabel", () => {
  it("tells accounts with the same code apart by their scope", () => {
    expect(accountPickerLabel({ ...base, isSystem: true }, new Map())).toBe("1120 · Bank accounts · system account");
    expect(accountPickerLabel(base, new Map())).toBe("1120 · Bank accounts · all companies");
    expect(accountPickerLabel({ ...base, companyId: "c1" }, new Map([["c1", "Kopi Lane"]]))).toBe("1120 · Bank accounts · only Kopi Lane");
    expect(accountPickerLabel({ ...base, companyId: "c9" }, new Map())).toBe("1120 · Bank accounts · only one company");
  });
});
