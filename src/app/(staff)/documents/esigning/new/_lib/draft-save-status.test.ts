import { describe, expect, it } from "vitest";
import { draftSaveStatus } from "./draft-save-status";

const base = { envelopeId: "e1", saving: false, unsaved: false, failed: false };

describe("draftSaveStatus", () => {
  it("says nothing before there is a draft", () => {
    expect(draftSaveStatus({ ...base, envelopeId: null, saving: true })).toBe("none");
  });

  it("says saving while a save runs", () => {
    expect(draftSaveStatus({ ...base, saving: true, unsaved: true })).toBe("saving");
  });

  it("says saved when nothing differs", () => {
    expect(draftSaveStatus(base)).toBe("saved");
  });

  it("says unsaved after a change", () => {
    expect(draftSaveStatus({ ...base, unsaved: true })).toBe("unsaved");
  });

  it("says failed when the change was refused", () => {
    expect(draftSaveStatus({ ...base, unsaved: true, failed: true })).toBe("failed");
  });

  it("still says saved after an error with nothing unsaved", () => {
    expect(draftSaveStatus({ ...base, failed: true })).toBe("saved");
  });
});
