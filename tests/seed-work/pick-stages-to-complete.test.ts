import { describe, expect, it } from "vitest";
import { pickStagesToComplete, type StageRef } from "../../prisma/seed-data/work/pick-stages-to-complete";

const stages: StageRef[] = [
  { id: "a", position: 1, status: "NOT_STARTED" },
  { id: "b", position: 2, status: "NOT_STARTED" },
  { id: "c", position: 3, status: "NOT_STARTED" },
  { id: "d", position: 4, status: "NOT_STARTED" },
];

describe("pickStagesToComplete", () => {
  it("picks the first stages in position order", () => {
    expect(pickStagesToComplete(stages, 2)).toEqual(["a", "b"]);
  });

  it("counts stages already finished toward the target", () => {
    const partly = [{ ...stages[0], status: "COMPLETED" }, ...stages.slice(1)];
    expect(pickStagesToComplete(partly, 2)).toEqual(["b"]);
  });

  it("returns nothing once the target is reached", () => {
    expect(pickStagesToComplete(stages, 0)).toEqual([]);
  });

  it("sorts by position before choosing", () => {
    const shuffled = [stages[2], stages[0], stages[3], stages[1]];
    expect(pickStagesToComplete(shuffled, 1)).toEqual(["a"]);
  });

  it("does not go below zero when stages are already past the target", () => {
    const done = stages.map((stage) => ({ ...stage, status: "COMPLETED" }));
    expect(pickStagesToComplete(done, 1)).toEqual([]);
  });
});
