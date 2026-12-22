import { describe, expect, it } from "vitest";
import { saveStatusText } from "./save-status-text";

describe("the line beside Save template", () => {
  it("says which version saving makes while something is unsaved, else when it was saved", () => {
    const at = { pending: false, dirty: false, version: 4 };
    expect(saveStatusText(at)).toBe("All saved. Documents already made never change.");
    expect(saveStatusText({ ...at, dirty: true, savedAt: "1 Dec 2026, 14:05" })).toBe("Not saved yet. Saving makes version 5.");
    expect(saveStatusText({ ...at, dirty: true, pending: true })).toBe("Saving…");
    expect(saveStatusText({ ...at, savedAt: "1 Dec 2026, 14:05", note: "1 reference is deleted." })).toBe("Saved 1 Dec 2026, 14:05. 1 reference is deleted.");
  });
});
