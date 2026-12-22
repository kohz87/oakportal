import { describe, expect, it } from "vitest";
import { AUTOMATION_ACTION_TYPES, AUTOMATION_TRIGGERS } from "./automation-kinds";
import { ACTION_LABEL, ACTION_TRIGGERS, TRIGGER_LABEL, TRIGGER_WHEN } from "./automation-labels";

// Every action and trigger has its plain words, so no raw code can reach a screen.
describe("automation labels", () => {
  it("has a label and a trigger list for every action", () => {
    for (const action of AUTOMATION_ACTION_TYPES) {
      expect(ACTION_LABEL[action]).toBeTruthy();
      expect(ACTION_TRIGGERS[action].length).toBeGreaterThan(0);
    }
  });

  it("has a label for every trigger", () => {
    for (const trigger of AUTOMATION_TRIGGERS) {
      expect(TRIGGER_LABEL[trigger]).toBeTruthy();
      expect(TRIGGER_WHEN[trigger]).toBeTruthy();
    }
  });

  it("allows AI review only on a submitted form response", () => {
    expect(ACTION_TRIGGERS.AI_REVIEW).toEqual(["FORM_SUBMITTED"]);
  });
});
