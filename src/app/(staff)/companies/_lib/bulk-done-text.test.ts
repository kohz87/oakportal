import { describe, expect, it } from "vitest";
import { bulkDoneText } from "./bulk-done-text";

describe("bulkDoneText", () => {
  it("says how many changed", () => {
    expect(bulkDoneText("Archived", { done: 3, skipped: 0 })).toBe("Archived 3 companies");
    expect(bulkDoneText("Archived", { done: 1, skipped: 0 })).toBe("Archived 1 company");
  });
  it("mentions skipped companies", () => {
    expect(bulkDoneText("Updated", { done: 2, skipped: 1 })).toBe("Updated 2 companies (1 skipped)");
  });
});
