import { describe, expect, it } from "vitest";
import { summarizeExtraction } from "./summarize-extraction";

describe("summarizeExtraction", () => {
  it("says nothing without AI, and reports each outcome in words", () => {
    expect(summarizeExtraction(null)).toBeNull();
    expect(summarizeExtraction({ status: "SUCCEEDED", documentId: "d1" })).toMatch(/Read with AI/);
    expect(summarizeExtraction({ status: "NOT_CONFIGURED" })).toMatch(/No AI connector/);
    expect(summarizeExtraction({ status: "NOT_CONFIGURED", needsDefault: true })).toMatch(/none is the default/);
    expect(summarizeExtraction({ status: "FAILED", documentId: "d1", message: "No text could be read." })).toBe("No text could be read.");
  });
});
