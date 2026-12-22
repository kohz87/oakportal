import { describe, expect, it } from "vitest";
import { runFactsView } from "./run-facts-view";

describe("runFactsView", () => {
  it("labels a fact with the question's words and masks an NRIC written in free text", () => {
    const rows = runFactsView({ "answer.note": "Director NRIC S1234567D", "answer.name": "Mei Ling Tan" }, { note: "Note" });
    expect(rows[0]).toEqual({ label: "Note", value: expect.any(String) });
    expect(rows[0]!.value).not.toContain("S1234567D");
    expect(rows[1]).toEqual({ label: "name", value: "Mei Ling Tan" });
  });

  it("shows an empty answer as No answer and a choice as its value", () => {
    const rows = runFactsView({ "answer.size": { value: "Large", detailText: "" }, "answer.note": null }, {});
    expect(rows).toEqual([
      { label: "size", value: "Large" },
      { label: "note", value: "No answer" },
    ]);
  });

  it("returns no rows for a fact set that is not an object", () => {
    expect(runFactsView(null, {})).toEqual([]);
    expect(runFactsView(["x"], {})).toEqual([]);
  });
});
