import { describe, expect, it } from "vitest";
import { draftSaveStatus, type DraftSaveInput, type DraftSaveMemory } from "./draft-save-status";
import { nextDraftSaveMemory } from "./next-draft-save-memory";

const idle: DraftSaveInput = { envelopeId: "e1", busy: null, error: null, snapshot: "A" };

// Walks the wizard through looks, the way the component does, and gives the status after each.
function walk(start: DraftSaveMemory, looks: DraftSaveInput[]) {
  let memory = start;
  return looks.map((look) => {
    memory = nextDraftSaveMemory(memory, look);
    return draftSaveStatus(memory, look);
  });
}

describe("draft save status", () => {
  it("is none until a draft exists and has been saved", () => {
    expect(walk({ wasBusy: false, saved: null }, [{ ...idle, envelopeId: null }])).toEqual(["none"]);
    expect(walk({ wasBusy: false, saved: null }, [idle])).toEqual(["none"]);
  });

  it("goes saving, then saved, when a save finishes", () => {
    expect(walk({ wasBusy: false, saved: null }, [{ ...idle, busy: "save" }, idle])).toEqual(["saving", "saved"]);
  });

  it("shows changes after a save as not saved, and saved again after the next save", () => {
    const edited = { ...idle, snapshot: "B" };
    expect(walk({ wasBusy: false, saved: null }, [{ ...idle, busy: "save" }, idle, edited, { ...edited, busy: "save" }, edited])).toEqual(["saving", "saved", "unsaved", "saving", "saved"]);
  });

  it("counts a resumed draft as saved, and a failed save as not saved", () => {
    expect(walk({ wasBusy: false, saved: "A" }, [idle])).toEqual(["saved"]);
    expect(walk({ wasBusy: false, saved: null }, [{ ...idle, busy: "save" }, { ...idle, error: "Could not save" }])).toEqual(["saving", "unsaved"]);
  });

  it("returns the same memory when nothing changed", () => {
    const memory = { wasBusy: false, saved: "A" };
    expect(nextDraftSaveMemory(memory, idle)).toBe(memory);
  });
});
