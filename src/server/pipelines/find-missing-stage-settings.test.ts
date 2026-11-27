import { describe, expect, it } from "vitest";
import { findMissingStageSettings } from "./find-missing-stage-settings";

describe("findMissingStageSettings", () => {
  it("asks for what each new type needs", () => {
    expect(findMissingStageSettings("FORM_REQUEST", {})).toHaveLength(1);
    expect(findMissingStageSettings("DOCUMENT_REQUEST", { items: [] })).toHaveLength(1);
    expect(findMissingStageSettings("APPROVAL", {})).toHaveLength(1);
    expect(findMissingStageSettings("CREATE_SERVICE", {})).toHaveLength(1);
    expect(findMissingStageSettings("WAIT_UNTIL", { mode: "DATE" })).toHaveLength(1);
  });

  it("accepts filled settings, and types that need none", () => {
    expect(findMissingStageSettings("FORM_REQUEST", { formId: "f1" })).toEqual([]);
    expect(findMissingStageSettings("DOCUMENT_REQUEST", { items: ["Bank statement"] })).toEqual([]);
    expect(findMissingStageSettings("APPROVAL", { approverRoleId: "r1" })).toEqual([]);
    expect(findMissingStageSettings("WAIT_UNTIL", { mode: "DUE_DATE" })).toEqual([]);
    expect(findMissingStageSettings("WAIT_UNTIL", { date: "2026-12-01" })).toEqual([]);
    expect(findMissingStageSettings("AGENT_STEP", {})).toEqual([]);
    expect(findMissingStageSettings("MANUAL", {})).toEqual([]);
  });
});
