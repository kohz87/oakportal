import { describe, expect, it } from "vitest";
import { noWorkspaceDataNote } from "./no-workspace-data-note";

describe("noWorkspaceDataNote", () => {
  it("says there is nothing here when no workspace can be named", () => {
    expect(noWorkspaceDataNote([])).toBe("Template files: this backup has no data for this workspace.");
  });
  it("names the one workspace to switch to", () => {
    expect(noWorkspaceDataNote(["Kopi Lane"])).toBe("Template files: this backup's data is in the Kopi Lane workspace. Switch to it and run again.");
  });
  it("names several workspaces", () => {
    expect(noWorkspaceDataNote(["Kopi Lane", "Harbourline"])).toBe(
      "Template files: this backup's data is in the Kopi Lane and Harbourline workspaces. Switch to one of them and run again.",
    );
    expect(noWorkspaceDataNote(["A", "B", "C"])).toContain("the A, B and C workspaces");
  });
});
