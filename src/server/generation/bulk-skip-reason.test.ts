import { describe, expect, it } from "vitest";
import { bulkSkipReason, type BulkGeneratedAction } from "./bulk-skip-reason";

describe("bulkSkipReason", () => {
  const cases: [BulkGeneratedAction, string, string | null][] = [
    ["finalise", "DRAFT", null],
    ["finalise", "FINALIZED", "already finalised"],
    ["finalise", "ARCHIVED", "archived"],
    ["archive", "DRAFT", null],
    ["archive", "FINALIZED", null],
    ["archive", "ARCHIVED", "already archived"],
    ["unarchive", "DRAFT", "not archived"],
    ["unarchive", "FINALIZED", "not archived"],
    ["unarchive", "ARCHIVED", null],
    ["delete", "DRAFT", null],
    ["delete", "FINALIZED", null],
    ["delete", "ARCHIVED", null],
  ];
  it.each(cases)("%s on %s gives %s", (action, status, expected) => {
    expect(bulkSkipReason(action, status)).toBe(expected);
  });
});
