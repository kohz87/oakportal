import { describe, expect, it } from "vitest";
import { findCurrentStage } from "./find-current-stage";

describe("findCurrentStage", () => {
  it("skips completed and skipped stages", () => {
    const stage = findCurrentStage([
      { id: "a", status: "COMPLETED" },
      { id: "b", status: "SKIPPED" },
      { id: "c", status: "WAITING" },
      { id: "d", status: "NOT_STARTED" },
    ]);
    expect(stage?.id).toBe("c");
  });

  it("returns undefined when every stage is closed", () => {
    expect(findCurrentStage([{ status: "COMPLETED" }])).toBeUndefined();
  });
});
