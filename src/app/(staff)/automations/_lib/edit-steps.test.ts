import { describe, expect, it } from "vitest";
import type { DraftStep } from "./draft-state";
import { editSteps } from "./edit-steps";

const task = (title: string): DraftStep => ({ actionType: "START_TASK", config: { titleTemplate: title } });
const hand = (n: number): DraftStep => ({ actionType: "HAND_TO_SCORE", config: { what: "task_from_step:" + String(n), instruction: "ZZ UX TEST" } });

// "The task from step N" follows the step it names when steps move or are removed.
describe("edit steps with a task handed to Score", () => {
  const steps = [task("first"), task("second"), hand(1)];

  it("follows the task when it moves", () => {
    const moved = editSteps(steps, { kind: "move", index: 0, by: 1 });
    expect(moved[2]!.config.what).toBe("task_from_step:2");
    expect(moved[1]!.config.titleTemplate).toBe("first");
  });

  it("is renumbered when an earlier step is removed, and cleared when its own task is", () => {
    const second = [task("first"), task("second"), hand(2)];
    expect(editSteps(second, { kind: "remove", index: 0 })[1]!.config.what).toBe("task_from_step:1");
    expect(editSteps(steps, { kind: "remove", index: 0 })[1]!.config.what).toBe("");
  });

  it("leaves the list it was given unchanged", () => {
    editSteps(steps, { kind: "move", index: 0, by: 1 });
    expect(steps[2]!.config.what).toBe("task_from_step:1");
  });
});
