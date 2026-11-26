import { describe, expect, it } from "vitest";
import { withCurrentOption } from "./with-current-option";

describe("withCurrentOption", () => {
  const options = [{ value: "c1", label: "Kopi Lane Holdings" }];

  it("adds a current value that the list does not have", () => {
    expect(withCurrentOption(options, { id: "c9", name: "Harbourline Logistics" })).toEqual([
      { value: "c1", label: "Kopi Lane Holdings" },
      { value: "c9", label: "Harbourline Logistics" },
    ]);
  });

  it("leaves the list alone when the value is there or there is none", () => {
    expect(withCurrentOption(options, { id: "c1", name: "Kopi Lane Holdings" })).toEqual(options);
    expect(withCurrentOption(options, null)).toEqual(options);
  });
});
