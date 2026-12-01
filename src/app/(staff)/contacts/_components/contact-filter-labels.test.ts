import { describe, expect, it } from "vitest";
import { contactFilterLabels } from "./contact-filter-labels";

describe("contactFilterLabels", () => {
  it("names the type filter", () => {
    expect(contactFilterLabels("CORPORATE")).toEqual(["Type: Corporate"]);
    expect(contactFilterLabels("INDIVIDUAL")).toEqual(["Type: Individual"]);
  });
  it("is empty for All", () => {
    expect(contactFilterLabels(undefined)).toEqual([]);
  });
});
