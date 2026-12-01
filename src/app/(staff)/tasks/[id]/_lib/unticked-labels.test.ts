import { describe, expect, it } from "vitest";
import { untickedLabels } from "./unticked-labels";

describe("untickedLabels", () => {
  it("lists only the items that are not ticked, in order", () => {
    const items = [
      { label: "Collect ID", isCompleted: true },
      { label: "Check the address", isCompleted: false },
      { label: "Send the welcome note", isCompleted: false },
    ];
    expect(untickedLabels(items)).toEqual(["Check the address", "Send the welcome note"]);
  });

  it("is empty when everything is ticked or there is no checklist", () => {
    expect(untickedLabels([{ label: "Collect ID", isCompleted: true }])).toEqual([]);
    expect(untickedLabels([])).toEqual([]);
  });
});
