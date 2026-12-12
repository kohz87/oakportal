import { describe, expect, it } from "vitest";
import { taskRowContext } from "./task-row-context";

describe("taskRowContext", () => {
  it("says when an earlier task was due and shortens the company name", () => {
    const text = taskRowContext("Kopi Lane Holdings Pte. Ltd.", "2026-10-31", "2026-12-12");
    expect(text).toBe("Was due 31 Oct 2026 · Kopi Lane Holdings");
    expect(text).not.toContain("Pte. Ltd.");
  });

  it("says due today for a task due on the same day", () => {
    expect(taskRowContext("Kopi Lane Holdings Pte. Ltd.", "2026-12-12", "2026-12-12")).toBe("Due today · Kopi Lane Holdings");
  });

  it("names an internal task when there is no company", () => {
    expect(taskRowContext(null, "2026-10-31", "2026-12-12")).toBe("Was due 31 Oct 2026 · Internal");
  });
});
