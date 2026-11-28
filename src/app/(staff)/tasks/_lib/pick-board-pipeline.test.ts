import { describe, expect, it } from "vitest";
import { pickBoardPipeline } from "./pick-board-pipeline";
import type { PipelineTaskCount } from "@/server/tasks/count-tasks-by-pipeline";

const counts: PipelineTaskCount[] = [
  { pipelineId: "p2", name: "Annual compliance", open: 2, total: 2 },
  { pipelineId: "p1", name: "Client Onboarding", open: 1, total: 3 },
];
const twins: PipelineTaskCount[] = [
  { pipelineId: "a1", name: "Annual compliance", open: 3, total: 3 },
  { pipelineId: "a2", name: "Annual compliance", open: 1, total: 1 },
];

describe("pickBoardPipeline", () => {
  it("defaults to the first (most open) pipeline and lists every pipeline with its id and open count", () => {
    const picked = pickBoardPipeline(counts, undefined);
    expect(picked).toEqual({
      options: [{ id: "p2", name: "Annual compliance", open: 2 }, { id: "p1", name: "Client Onboarding", open: 1 }],
      selected: "p2",
      pipelineId: "p2",
    });
  });

  it("uses the asked-for pipeline id and ignores an unknown one", () => {
    expect(pickBoardPipeline(counts, "p1")).toMatchObject({ selected: "p1", pipelineId: "p1" });
    expect(pickBoardPipeline(counts, "Nope").selected).toBe("p2");
  });

  it("still accepts an old link that carries the pipeline name", () => {
    expect(pickBoardPipeline(counts, "Client Onboarding")).toMatchObject({ selected: "p1", pipelineId: "p1" });
  });

  it("tells two pipelines with the same name apart by id", () => {
    expect(pickBoardPipeline(twins, "a2")).toMatchObject({ selected: "a2", pipelineId: "a2" });
    expect(pickBoardPipeline(twins, "Annual compliance").pipelineId).toBe("a1");
  });

  it("has no selection when there are no tasks", () => {
    expect(pickBoardPipeline([], undefined)).toEqual({ options: [], selected: null, pipelineId: null });
  });
});
