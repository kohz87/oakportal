import { describe, expect, it } from "vitest";
import { rateOrderBy } from "./rate-order-by";

describe("rateOrderBy", () => {
  it("keeps the list's own order with no sort, ending on the id", () => {
    expect(rateOrderBy(undefined)).toEqual([{ rateDate: "desc" }, { sourceCurrency: "asc" }, { id: "asc" }]);
  });
  it("puts the column first and always ends on the id", () => {
    for (const key of ["sourceCurrency", "rate", "inverseRate", "sourceLabel", "rateDayKey"]) {
      const order = rateOrderBy(key, "desc");
      expect(order.at(-1)).toEqual({ id: "asc" });
    }
    expect(rateOrderBy("rate", "desc")[0]).toEqual({ rate: "desc" });
  });
  it("puts a missing inverse last in both directions", () => {
    expect(rateOrderBy("inverseRate", "asc")[0]).toEqual({ inverseRate: { sort: "asc", nulls: "last" } });
    expect(rateOrderBy("inverseRate", "desc")[0]).toEqual({ inverseRate: { sort: "desc", nulls: "last" } });
  });
});
