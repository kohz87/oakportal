import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { parseStageActionConfig } from "./stage-action-config";
import { readStoredConfig } from "./read-stored-config";

describe("parseStageActionConfig", () => {
  it("numbers checklist items by position", () => {
    const config = parseStageActionConfig("MANUAL", { checklistItems: [{ label: "Call client" }, { label: "File" }] });
    expect(config.checklistItems).toEqual([
      { label: "Call client", position: 0 },
      { label: "File", position: 1 },
    ]);
    expect(config.branches).toEqual([]);
  });

  it("rejects settings that do not belong to the action type", () => {
    expect(() => parseStageActionConfig("MANUAL", { templateIds: ["t1"] })).toThrow(ValidationError);
    expect(() => parseStageActionConfig("ESIGNING", { signingOrder: "RANDOM" })).toThrow(ValidationError);
  });

  it("reads an empty stored value as no checklist and no branches", () => {
    expect(readStoredConfig(null)).toEqual({ checklistItems: [], branches: [] });
  });
});
