import { describe, expect, it } from "vitest";
import { stageUndoText } from "./stage-undo-text";

describe("stageUndoText", () => {
  it("names the stage put back and the one it came from", () => {
    expect(stageUndoText(null, "Active", "Dormant")).toBe("Stage changed back to Active (from Dormant)");
  });
  it("shows the refusal instead when the stage was changed meanwhile", () => {
    expect(stageUndoText("The stage changed meanwhile.", "Active", "Dormant")).toBe("The stage changed meanwhile.");
  });
});
