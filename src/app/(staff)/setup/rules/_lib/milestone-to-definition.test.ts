import { describe, expect, it } from "vitest";
import { milestoneToDefinition } from "./milestone-to-definition";
import { newMilestoneDraft } from "./new-milestone-draft";

describe("milestoneToDefinition", () => {
  it("builds the stored shape from simple fields", () => {
    const draft = { ...newMilestoneDraft(), key: " due ", name: "Due", simple: { ...newMilestoneDraft().simple, day: "7" } };
    const result = milestoneToDefinition(draft, 2);
    expect(result.error).toBeNull();
    expect(result.milestone).toMatchObject({ key: "due", name: "Due", generationMode: "ONCE_PER_CYCLE", displayOrder: 2, expression: { kind: "DAY_OF_MONTH", day: 7 } });
  });
  it("reports invalid JSON without throwing", () => {
    const result = milestoneToDefinition({ ...newMilestoneDraft(), mode: "json", json: "{oops" }, 0);
    expect(result.error).toBe("The date rule is not valid JSON.");
    expect(result.milestone.expression).toBeNull();
  });
});
