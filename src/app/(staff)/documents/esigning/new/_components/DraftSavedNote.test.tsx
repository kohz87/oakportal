import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DraftSavedNote } from "./DraftSavedNote";

describe("DraftSavedNote", () => {
  it("says nothing before a draft exists", () => {
    expect(renderToStaticMarkup(<DraftSavedNote envelopeId={null} busy={null} error={null} snapshot="A" />)).toBe("");
  });
  it("says Draft saved for a draft that is saved", () => {
    expect(renderToStaticMarkup(<DraftSavedNote envelopeId="e1" busy={null} error={null} snapshot="A" />)).toContain("Draft saved");
  });
  it("says Saving while a save runs, and not saved after an error", () => {
    expect(renderToStaticMarkup(<DraftSavedNote envelopeId="e1" busy="save" error={null} snapshot="A" />)).toContain("Saving...");
    expect(renderToStaticMarkup(<DraftSavedNote envelopeId="e1" busy={null} error="Something failed" snapshot="A" />)).toContain("Changes not saved yet");
  });
});
