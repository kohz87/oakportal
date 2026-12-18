import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DraftSavedNote } from "./DraftSavedNote";

const render = (status: Parameters<typeof DraftSavedNote>[0]["status"], savedAt: Date | null = null) =>
  renderToStaticMarkup(<DraftSavedNote status={status} savedAt={savedAt} />);

describe("DraftSavedNote", () => {
  it("says nothing before there is a draft", () => {
    expect(render("none")).toBe("");
  });

  it("says Draft saved with the time in Singapore", () => {
    expect(render("saved", new Date("2026-12-17T06:05:00Z"))).toContain(">Draft saved 14:05<");
  });

  it("says Draft saved with no time for a resumed draft", () => {
    expect(render("saved")).toContain(">Draft saved<");
  });

  it("says saving, not saved yet, and Not saved in red", () => {
    expect(render("saving")).toContain("Saving...");
    expect(render("unsaved")).toContain("Changes not saved yet");
    expect(render("failed")).toContain('<span class="form-error" role="status">Not saved</span>');
  });
});
