import { describe, expect, it } from "vitest";
import { formatPreviewOccurrences } from "./format-preview-occurrences";

describe("formatPreviewOccurrences", () => {
  it("formats due dates in Singapore time", () => {
    const due = new Date("2026-11-30T00:00:00+08:00");
    const rows = formatPreviewOccurrences([
      { key: "FY2026", label: "FY 2026", dueDate: due, statutoryDueDate: due, milestones: [{ key: "due", label: "Due", date: due }] },
    ]);
    expect(rows).toEqual([{ key: "FY2026", label: "FY 2026", dueDate: "30 Nov 2026", milestones: [{ key: "due", label: "Due", date: "30 Nov 2026" }] }]);
  });
});
