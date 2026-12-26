import { describe, expect, it } from "vitest";
import { saveStatusText } from "./save-status-text";

describe("the line beside Publish", () => {
  it("says which version publishing makes while something is not published, else which one is", () => {
    const at = { pending: false, unpublished: false, version: 4 };
    expect(saveStatusText(at)).toBe("Version 4 is published. Documents already made never change.");
    expect(saveStatusText({ ...at, unpublished: true, note: "ZZ" })).toBe("Not published yet. Publishing makes version 5.");
    expect(saveStatusText({ ...at, unpublished: true, pending: true })).toBe("Publishing…");
    expect(saveStatusText({ ...at, note: "1 reference is deleted." })).toBe("Version 4 is published. 1 reference is deleted.");
  });
});
