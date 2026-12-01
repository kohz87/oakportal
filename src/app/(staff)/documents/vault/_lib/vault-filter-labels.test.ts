import { describe, expect, it } from "vitest";
import type { VaultListParams } from "./read-vault-list-params";
import { vaultFilterLabels } from "./vault-filter-labels";

const base: VaultListParams = { view: "queue", status: "all", category: "", companyId: "", q: "zz", folder: "" };

describe("vaultFilterLabels", () => {
  it("names nothing when only a search is set", () => {
    expect(vaultFilterLabels(base, [], [])).toEqual([]);
  });
  it("names the status tile, category and company", () => {
    const labels = vaultFilterLabels({ ...base, status: "review", category: "PAYROLL", companyId: "c1" }, [{ value: "c1", label: "Maple Pte Ltd" }], [{ value: "PAYROLL", label: "Payroll" }]);
    expect(labels).toEqual(["Status: Pending review", "Category: Payroll", "Maple Pte Ltd"]);
  });
});
