import { describe, expect, it } from "vitest";
import { TaskStageStatus } from "@/generated/prisma/client";
import { pickCurrentStage } from "./pick-current-stage";

describe("pickCurrentStage", () => {
  it("picks the first open stage in position order", () => {
    const stages = [
      { id: "b", position: 2, status: TaskStageStatus.WAITING },
      { id: "a", position: 1, status: TaskStageStatus.COMPLETED },
      { id: "c", position: 3, status: TaskStageStatus.NOT_STARTED },
    ];
    expect(pickCurrentStage(stages)?.id).toBe("b");
  });

  it("falls back to the last stage when every stage is closed", () => {
    const stages = [
      { id: "a", position: 1, status: TaskStageStatus.COMPLETED },
      { id: "b", position: 2, status: TaskStageStatus.SKIPPED },
    ];
    expect(pickCurrentStage(stages)?.id).toBe("b");
    expect(pickCurrentStage([])).toBeNull();
  });
});
