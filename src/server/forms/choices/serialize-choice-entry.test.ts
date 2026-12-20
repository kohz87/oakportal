import { describe, expect, it } from "vitest";
import { serializeChoiceEntry } from "./serialize-choice-entry";

describe("serializeChoiceEntry", () => {
  it("returns the value alone when there is no detail and no children", () => {
    expect(serializeChoiceEntry({ value: "Alpha", detailText: "  ", children: [] })).toBe("Alpha");
  });

  it("keeps detail text", () => {
    expect(serializeChoiceEntry({ value: "Other", detailText: " Made up note ", children: [] })).toEqual({
      value: "Other",
      detailText: "Made up note",
    });
  });

  it("keeps children and drops an empty detail key", () => {
    expect(
      serializeChoiceEntry({
        value: "Parent",
        detailText: "",
        children: [{ value: "Child", detailText: "", children: [] }],
      }),
    ).toEqual({ value: "Parent", children: ["Child"] });
  });

  it("trims and caps detail text at 5000", () => {
    const long = "x".repeat(6000);
    const result = serializeChoiceEntry({ value: "Other", detailText: "  " + long, children: [] });
    expect(typeof result === "object" && result.detailText?.length).toBe(5000);
  });
});
