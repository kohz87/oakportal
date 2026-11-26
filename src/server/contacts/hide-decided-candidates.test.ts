import { describe, expect, it } from "vitest";
import { hideDecidedCandidates, type StoredDuplicateDecision } from "./hide-decided-candidates";

const fingerprints = { a: "fa", b: "fb" };
const candidates = [{ contactId: "b" }];
const decided = (overrides: Partial<StoredDuplicateDecision> = {}): StoredDuplicateDecision => ({
  leftContactId: "a",
  rightContactId: "b",
  decision: "NOT_DUPLICATE",
  leftFingerprint: "fa",
  rightFingerprint: "fb",
  ...overrides,
});

describe("hideDecidedCandidates", () => {
  it("keeps every candidate when no decision exists", () => {
    expect(hideDecidedCandidates("a", candidates, [], fingerprints)).toEqual(candidates);
  });

  it("hides a candidate ruled out while both records are unchanged", () => {
    expect(hideDecidedCandidates("a", candidates, [decided()], fingerprints)).toEqual([]);
  });

  it("brings the candidate back when either record has changed since the decision", () => {
    expect(hideDecidedCandidates("a", candidates, [decided()], { a: "fa", b: "changed" })).toEqual(candidates);
  });

  it("reads the decision the same way round when the subject is on the right", () => {
    const reversed = decided({ leftContactId: "b", rightContactId: "a", leftFingerprint: "fb", rightFingerprint: "fa" });
    expect(hideDecidedCandidates("a", candidates, [reversed], fingerprints)).toEqual([]);
  });

  it("keeps a candidate whose decision says it is a duplicate", () => {
    expect(hideDecidedCandidates("a", candidates, [decided({ decision: "DUPLICATE" })], fingerprints)).toEqual(candidates);
  });
});
