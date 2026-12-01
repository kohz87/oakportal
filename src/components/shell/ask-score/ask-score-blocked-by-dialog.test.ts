import { describe, expect, it } from "vitest";
import { askScoreBlockedByDialog } from "./ask-score-blocked-by-dialog";

describe("askScoreBlockedByDialog", () => {
  it("is true when a modal dialog is open", () => {
    expect(askScoreBlockedByDialog({ querySelector: () => ({}) as Element })).toBe(true);
  });
  it("is false with no dialog, and the selector leaves out the Score window itself", () => {
    let seen = "";
    const doc = { querySelector: (selector: string) => ((seen = selector), null) };
    expect(askScoreBlockedByDialog(doc)).toBe(false);
    expect(seen).toContain(":not(.spanel)");
  });
});
