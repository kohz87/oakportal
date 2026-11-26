import { describe, expect, it } from "vitest";
import { buildDraftDefinition } from "./build-draft-definition";
import { newMilestoneDraft } from "./new-milestone-draft";

describe("buildDraftDefinition", () => {
  it("assembles a definition the schema can accept", () => {
    const result = buildDraftDefinition({
      code: "SG_TEST",
      name: "Test rule",
      description: "",
      recurrence: { kind: "ANNUALLY", interval: "1" },
      applicability: {},
      parameters: [],
      milestones: [{ ...newMilestoneDraft(), key: "due", name: "Due" }],
    });
    expect(result.localErrors).toEqual({});
    expect(result.definition).toMatchObject({ code: "SG_TEST", description: null, recurrence: { kind: "ANNUALLY" } });
    expect(result.definition.milestones).toHaveLength(1);
  });
  it("reports a bad custom interval and bad JSON under stored paths", () => {
    const result = buildDraftDefinition({
      code: "SG_TEST",
      name: "Test rule",
      description: "",
      recurrence: { kind: "CUSTOM", interval: "x" },
      applicability: {},
      parameters: [],
      milestones: [{ ...newMilestoneDraft(), mode: "json", json: "[" }],
    });
    expect(Object.keys(result.localErrors).sort()).toEqual(["definition.milestones.0.expression", "definition.recurrence.interval"]);
  });
});
