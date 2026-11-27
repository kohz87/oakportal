import { describe, expect, it } from "vitest";
import { toDraftRows, type DraftSourceStage } from "./to-draft-rows";

const stages: DraftSourceStage[] = [
  {
    id: "s1",
    name: "KYC/CDD declarations",
    description: null,
    position: 1,
    actionType: "MANUAL",
    isRequired: true,
    actionConfig: {
      checklistItems: [{ label: "Passport copy", position: 0 }],
      branches: [{ outcomeType: "COMPANY", goToStageId: "s3" }],
    },
  },
  { id: "s2", name: "Risk review", description: "Manager sign-off", position: 2, actionType: "MANUAL", isRequired: false, limitDays: 3, actionConfig: {} },
  { id: "s3", name: "Generate resolution", description: null, position: 3, actionType: "DOCUMENT_GENERATION", isRequired: true, actionConfig: { templateIds: ["t1"] } },
];

describe("toDraftRows", () => {
  it("reads the checklist, branch and kept settings of each stage", () => {
    const [first] = toDraftRows(stages);
    expect(first?.checklistText).toBe("Passport copy");
    expect(first?.branchTargetId).toBe("s3");
    expect(first?.branchText).toBe("Branch to Generate resolution");
    expect(first?.keptSettings).toBe("{}");
  });

  it("keeps settings other than the checklist and branches", () => {
    const row = toDraftRows(stages)[2];
    expect(row?.keptSettings).toBe('{"templateIds":["t1"]}');
    expect(row?.typeLabel).toBe("Document generation");
  });

  it("carries the stage time limit", () => {
    const rows = toDraftRows(stages);
    expect(rows[1]?.limitDays).toBe(3);
    expect(rows[0]?.limitDays).toBeNull();
  });

  it("offers only the later stages as branch targets", () => {
    const row = toDraftRows(stages)[1];
    expect(row?.branchOptions).toEqual([{ value: "s3", label: "3. Generate resolution" }]);
  });
});
