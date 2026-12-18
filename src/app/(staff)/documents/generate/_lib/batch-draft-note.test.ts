import { describe, expect, it } from "vitest";
import { batchDraftNote, type BatchDraftNoteInput } from "./batch-draft-note";

const savedAt = new Date("2026-12-17T06:05:00Z");

function input(overrides: Partial<BatchDraftNoteInput> = {}): BatchDraftNoteInput {
  return { draftId: "ZZ-DRAFT-1", savedKey: "k1", key: "k1", saving: false, failed: false, savedAt: null, ...overrides };
}

describe("batchDraftNote", () => {
  it("says Saving... while a save runs", () => {
    expect(batchDraftNote(input({ saving: true }))).toBe("Saving...");
  });

  it("says Not saved after a refused save", () => {
    expect(batchDraftNote(input({ failed: true }))).toBe("Not saved");
  });

  it("says nothing for a batch never saved", () => {
    expect(batchDraftNote(input({ draftId: null, savedKey: null }))).toBeNull();
  });

  it("says Changes not saved yet when the state differs from the last save", () => {
    expect(batchDraftNote(input({ key: "k2" }))).toBe("Changes not saved yet");
  });

  it("says Draft saved with the Singapore clock time of the save", () => {
    expect(batchDraftNote(input({ savedAt }))).toBe("Draft saved 14:05");
  });

  it("says Draft saved with no time when the save time is not known", () => {
    expect(batchDraftNote(input({ savedAt: null }))).toBe("Draft saved");
  });

  it("shows Saving... before the no-draft case, so a first save reads as in progress", () => {
    expect(batchDraftNote(input({ draftId: null, savedKey: null, saving: true }))).toBe("Saving...");
  });
});
