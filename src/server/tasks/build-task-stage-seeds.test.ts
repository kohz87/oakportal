import { describe, expect, it } from "vitest";
import { buildTaskStageSeeds, type SeedSourceStage } from "./build-task-stage-seeds";

const base = { description: null, icon: "check", isRequired: true };
const source: SeedSourceStage[] = [
  {
    ...base,
    id: "s1",
    name: "Company profile",
    position: 1,
    actionType: "COMPANY_PROFILE",
    actionConfig: {
      checklistItems: [{ label: "Confirm UEN", position: 0 }],
      branches: [{ outcomeType: "COMPANY", goToStageId: "s3" }],
    },
  },
  { ...base, id: "s2", name: "Review", position: 2, actionType: "MANUAL", actionConfig: { checklistItems: [], branches: [] } },
  { ...base, id: "s3", name: "E-signing", position: 3, actionType: "ESIGNING", actionConfig: null },
];

describe("buildTaskStageSeeds", () => {
  it("copies names, order and checklist labels", () => {
    const seeds = buildTaskStageSeeds(source);
    expect(seeds.map((seed) => seed.name)).toEqual(["Company profile", "Review", "E-signing"]);
    expect(seeds[0]?.checklist).toEqual(["Confirm UEN"]);
    expect(seeds[2]?.checklist).toEqual([]);
  });

  it("turns branch targets from stage ids into positions", () => {
    const seeds = buildTaskStageSeeds(source);
    expect(seeds[0]?.actionConfig.branches).toEqual([{ outcomeType: "COMPANY", goToPosition: 3 }]);
  });
});
