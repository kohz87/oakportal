import { describe, expect, it } from "vitest";
import { rulesEditorView } from "./rules-editor-view";

describe("rulesEditorView", () => {
  it("shows the answer type, text checks and default for a plain short text", () => {
    const view = rulesEditorView({ type: "SHORT_TEXT", inputType: null });
    expect(view).toMatchObject({ answerType: true, text: true, defaultValue: true, date: false, upload: false });
  });

  it("shows the date bounds and default for a date", () => {
    const view = rulesEditorView({ type: "SHORT_TEXT", inputType: "date" });
    expect(view).toMatchObject({ answerType: true, date: true, defaultValue: true, text: false });
  });

  it("shows the text checks and default for a long text", () => {
    const view = rulesEditorView({ type: "LONG_TEXT", inputType: null });
    expect(view).toMatchObject({ text: true, defaultValue: true, answerType: false });
  });

  it("shows only the upload limits for a file question", () => {
    const view = rulesEditorView({ type: "FILE_UPLOAD", inputType: null });
    expect(view).toEqual({ answerType: false, text: false, number: false, date: false, phone: false, timeZone: false, defaultValue: false, upload: true });
  });

  it("shows nothing for a choice question", () => {
    const view = rulesEditorView({ type: "SINGLE_CHOICE", inputType: null });
    expect(Object.values(view).some(Boolean)).toBe(false);
  });

  it("shows nothing but no answer type for a list question", () => {
    const view = rulesEditorView({ type: "SHORT_TEXT", inputType: "shareholding_list" });
    expect(Object.values(view).some(Boolean)).toBe(false);
  });
});
