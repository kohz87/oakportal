import { describe, expect, it } from "vitest";
import { billingBulkRows } from "./billing-bulk-rows";

const rows = [
  { id: "a", status: "OPEN" as const },
  { id: "b", status: "BILLED" as const },
  { id: "c", status: "OPEN" as const },
];

describe("billingBulkRows", () => {
  it("keeps the ticked rows that are on the page and open", () => {
    expect(billingBulkRows(rows, ["a", "c"]).map((r) => r.id)).toEqual(["a", "c"]);
  });
  it("drops ticked ids that are not on the page or not open", () => {
    expect(billingBulkRows(rows, ["a", "b", "gone"]).map((r) => r.id)).toEqual(["a"]);
    expect(billingBulkRows(rows, [])).toEqual([]);
  });
});
