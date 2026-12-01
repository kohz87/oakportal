import { describe, expect, it } from "vitest";
import type { DraftRow } from "../[id]/_lib/to-draft-rows";
import { stageDetailParts } from "./stage-detail-parts";

const base: DraftRow = {
  id: "s1",
  position: 1,
  name: "Collect documents",
  description: "",
  actionType: "MANUAL",
  typeLabel: "Manual",
  typeTone: "grey",
  isRequired: true,
  limitDays: null,
  branchTargetId: "",
  branchText: null,
  checklistText: "",
  keptSettings: "{}",
  branchOptions: [],
};

describe("stageDetailParts", () => {
  it("says No time limit when there is none", () => {
    expect(stageDetailParts(base)).toEqual(["No time limit"]);
  });
  it("shows the limit, optional flag and checklist items", () => {
    const row = { ...base, isRequired: false, limitDays: 1, checklistText: "Passport\n\nBill" };
    expect(stageDetailParts(row)).toEqual(["Optional", "Limit 1 day", "Checklist: Passport, Bill"]);
  });
});
