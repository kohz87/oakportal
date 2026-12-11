import { describe, expect, it } from "vitest";
import { buildPipelineChoices, type ListedPipeline } from "./build-pipeline-choices";
import { pickDefaultPipelineId } from "./pick-default-pipeline-id";

// A listed pipeline as listPipelines returns it.
function pipeline(id: string, name: string, createdAt: string, live: { id: string; version: number } | null): ListedPipeline {
  const created = new Date(createdAt);
  return {
    id,
    name,
    description: null,
    createdAt: created,
    updatedAt: created,
    liveVersion: live ? { id: live.id, version: live.version, publishedAt: created, stageCount: 0 } : null,
    draftVersionId: null,
  };
}

describe("buildPipelineChoices", () => {
  it("labels a pipeline with its name and live version, and lists its stages in order", () => {
    const stages = new Map([["v1", [{ name: "Gather", actionType: "MANUAL" }, { name: "Sign", actionType: "ESIGNING" }]]]);
    const choices = buildPipelineChoices([pipeline("p1", "Annual compliance", "2026-02-01T04:00:00Z", { id: "v1", version: 2 })], stages);
    expect(choices).toEqual([
      { value: "v1", label: "Annual compliance · version 2", stages: [{ name: "Gather", actionType: "MANUAL" }, { name: "Sign", actionType: "ESIGNING" }] },
    ]);
  });

  it("adds the created date to same-named copies so they can be told apart", () => {
    const choices = buildPipelineChoices(
      [
        pipeline("p1", "Client Onboarding", "2026-03-03T04:00:00Z", { id: "v1", version: 1 }),
        pipeline("p2", "Client Onboarding", "2026-05-06T04:00:00Z", { id: "v2", version: 1 }),
      ],
      new Map(),
    );
    expect(choices.map((choice) => choice.label)).toEqual([
      "Client Onboarding · version 1 · created 3 Mar 2026",
      "Client Onboarding · version 1 · created 6 May 2026",
    ]);
  });

  it("shows the time too when same-named copies were created on the same day", () => {
    const choices = buildPipelineChoices(
      [
        pipeline("p1", "Client Onboarding", "2026-03-03T04:00:00Z", { id: "v1", version: 1 }),
        pipeline("p2", "Client Onboarding", "2026-03-03T06:30:00Z", { id: "v2", version: 1 }),
      ],
      new Map(),
    );
    expect(choices[0]?.label).not.toBe(choices[1]?.label);
    expect(choices[0]?.label).toBe("Client Onboarding · version 1 · created 3 Mar 2026, 12:00");
    expect(choices[1]?.label).toBe("Client Onboarding · version 1 · created 3 Mar 2026, 14:30");
  });

  it("leaves out a pipeline with no live version, but a same-named live one still shows its date", () => {
    const choices = buildPipelineChoices(
      [
        pipeline("p1", "Client Onboarding", "2026-03-03T04:00:00Z", { id: "v1", version: 1 }),
        pipeline("p2", "Client Onboarding", "2026-05-06T04:00:00Z", null),
      ],
      new Map(),
    );
    expect(choices.map((choice) => choice.value)).toEqual(["v1"]);
    expect(choices[0]?.label).toBe("Client Onboarding · version 1 · created 3 Mar 2026");
  });
});

describe("pickDefaultPipelineId", () => {
  it("picks the oldest live Client Onboarding by id, not the first in the list", () => {
    const id = pickDefaultPipelineId([
      pipeline("p0", "Annual compliance", "2026-01-01T04:00:00Z", { id: "vA", version: 1 }),
      pipeline("p1", "Client Onboarding", "2026-06-01T04:00:00Z", { id: "vNew", version: 1 }),
      pipeline("p2", "Client Onboarding", "2026-03-03T04:00:00Z", { id: "vOld", version: 1 }),
    ]);
    expect(id).toBe("vOld");
  });

  it("falls back to the first live pipeline when there is no Client Onboarding", () => {
    const id = pickDefaultPipelineId([
      pipeline("p0", "Annual compliance", "2026-01-01T04:00:00Z", null),
      pipeline("p1", "Annual compliance", "2026-02-01T04:00:00Z", { id: "vFirst", version: 1 }),
      pipeline("p2", "Year-end", "2026-02-01T04:00:00Z", { id: "vSecond", version: 1 }),
    ]);
    expect(id).toBe("vFirst");
  });

  it("returns an empty string when no pipeline has a live version", () => {
    expect(pickDefaultPipelineId([])).toBe("");
    expect(pickDefaultPipelineId([pipeline("p0", "Client Onboarding", "2026-01-01T04:00:00Z", null)])).toBe("");
  });
});
