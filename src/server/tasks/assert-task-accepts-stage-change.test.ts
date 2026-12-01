import { describe, expect, it } from "vitest";
import { assertTaskAcceptsStageChange } from "./assert-task-accepts-stage-change";

describe("assertTaskAcceptsStageChange", () => {
  it("lets an open task change stages", () => {
    expect(() => assertTaskAcceptsStageChange("IN_PROGRESS")).not.toThrow();
    expect(() => assertTaskAcceptsStageChange("NOT_STARTED")).not.toThrow();
  });
  it("says in plain words why a held task cannot, never with the raw status", () => {
    expect(() => assertTaskAcceptsStageChange("PAUSED")).toThrow("This task is paused. Resume it to change stages.");
    for (const status of ["WAITING_ON_CLIENT", "FAILED", "CANCELLED", "COMPLETED"] as const) {
      expect(() => assertTaskAcceptsStageChange(status)).toThrow(/^This task/);
      expect(() => assertTaskAcceptsStageChange(status)).not.toThrow(status);
    }
  });
});
