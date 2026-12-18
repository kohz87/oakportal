import { describe, expect, it } from "vitest";
import { orderForCompany } from "./order-for-company";

const rows = [{ id: "other", companyId: "co2" }, { id: "general", companyId: null }, { id: "own", companyId: "co1" }, { id: "general2" }];
const ids = (companyId: string | null) => orderForCompany<{ id: string; companyId?: string | null }>(rows, companyId).map((row) => row.id);

describe("orderForCompany", () => {
  it("puts the company's own first, then general ones, then another company's", () => {
    expect(ids("co1")).toEqual(["own", "general", "general2", "other"]);
  });

  it("puts general ones first without a company", () => {
    expect(ids(null)).toEqual(["general", "general2", "other", "own"]);
  });
});
