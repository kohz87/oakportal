import { describe, expect, it } from "vitest";
import { groupNotes } from "./group-notes";
import { wordSampleProblem } from "./word-sample-problem";

describe("groupNotes", () => {
  it("gives one row for each different thing, with three places and how many more", () => {
    const note = (what: string, place: string, part: "changed" | "missing" = "missing") => ({ part, code: "x", what, place });
    const rows = groupNotes([note("A", "one"), note("B", "one"), note("A", "one"), note("A", "two"), note("A", "three"), note("A", "four"), note("A", "five"), note("C", "one", "changed")], "missing");
    expect(rows).toEqual([{ what: "A", places: "one · two · three · and 2 more places" }, { what: "B", places: "one" }]);
  });
});

describe("wordSampleProblem", () => {
  it("says why a Word template cannot be shown, and nothing when it can", () => {
    const ready = { fileState: "ready" as const, needs: [], needsAgreement: false };
    expect(wordSampleProblem(ready)).toBeNull();
    expect(wordSampleProblem(undefined)).toContain("archived");
    expect(wordSampleProblem({ ...ready, fileState: "missing" })).toContain("hasn't been imported");
    expect(wordSampleProblem({ ...ready, needsAgreement: true })).toContain("made for an agreement");
    expect(wordSampleProblem({ ...ready, needs: ["reusable partials"] })).toContain("uses reusable partials");
  });
});
