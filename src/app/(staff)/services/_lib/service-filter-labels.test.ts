import { describe, expect, it } from "vitest";
import { serviceFilterLabels } from "./service-filter-labels";

describe("serviceFilterLabels", () => {
  it("names nothing for the default Active view", () => {
    expect(serviceFilterLabels({ q: "x" })).toEqual([]);
    expect(serviceFilterLabels({ status: "active" })).toEqual([]);
  });
  it("names the status and the family", () => {
    expect(serviceFilterLabels({ status: "paused", family: "Tax" })).toEqual(["Status: Paused", "Family: Tax"]);
    expect(serviceFilterLabels({ status: "archived" })).toEqual(["Status: Archived"]);
  });
});
