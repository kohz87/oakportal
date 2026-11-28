import { describe, expect, it } from "vitest";
import { pickBoardPipeline } from "./pick-board-pipeline";
import type { PipelineTaskCount } from "@/server/tasks/count-tasks-by-pipeline";

const counts: PipelineTaskCount[] = [
  { pipelineId: "p2", name: "Annual compliance", open: 2, total: 2 },
  { pipelineId: "p1", name: "Client Onboarding", open: 1, total: 3 },
];

describe("pickBoardPipeline", () => {
  it("defaults to the first (most open) pipeline and lists every pipeline with its open count", () => {
    const picked = pickBoardPipeline(counts, undefined);
    expect(picked).toEqual({ options: [{ name: "Annual compliance", open: 2 }, { name: "Client Onboarding", open: 1 }], selected: "Annual compliance", pipelineId: "p2" });
  });

  it("uses the asked-for pipeline and ignores an unknown name", () => {
    expect(pickBoardPipeline(counts, "Client Onboarding")).toMatchObject({ selected: "Client Onboarding", pipelineId: "p1" });
    expect(pickBoardPipeline(counts, "Nope").selected).toBe("Annual compliance");
  });

  it("has no selection when there are no tasks", () => {
    expect(pickBoardPipeline([], undefined)).toEqual({ options: [], selected: null, pipelineId: null });
  });
});
