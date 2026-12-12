// Builder saves: a choice keeps its stored entry unless the person changes it. Also the matching of a posted answer.
import { describe, expect, it } from "vitest";
import { matchStoredValue } from "@/server/forms/match-stored-value";
import { mergeEditedChoices } from "@/server/forms/merge-edited-choices";
import { readStoredChoices } from "@/server/forms/read-stored-choices";

const originals = [
  { label: "I agree to the terms", value: "Yes", requiredSelected: true },
  { label: "Send updates", value: "updates", defaultSelected: true },
];
const entries = readStoredChoices(originals);

describe("mergeEditedChoices", () => {
  it("gives the original objects when the lines are unchanged", () => {
    const out = mergeEditedChoices(["I agree to the terms", "Send updates"], entries);
    expect(out[0]).toBe(originals[0]);
    expect(out[1]).toBe(originals[1]);
  });

  it("gives the original objects in the new order when the lines are reordered", () => {
    const out = mergeEditedChoices(["Send updates", "I agree to the terms"], entries);
    expect(out).toEqual([originals[1], originals[0]]);
    expect(out[0]).toBe(originals[1]);
  });

  it("adds a new line as a label and value pair", () => {
    const out = mergeEditedChoices(["I agree to the terms", "Send updates", "Share news"], entries);
    expect(out).toEqual([originals[0], originals[1], { label: "Share news", value: "Share news" }]);
  });

  it("drops a removed line", () => {
    expect(mergeEditedChoices(["Send updates"], entries)).toEqual([originals[1]]);
  });

  it("keeps the value and flags when only the first line is reworded", () => {
    expect(mergeEditedChoices(["I agree", "Send updates"], entries)).toEqual([
      { label: "I agree", value: "Yes", requiredSelected: true },
      originals[1],
    ]);
  });

  it("keeps the value and every other key of a reworded choice that has no flags", () => {
    const plain = readStoredChoices([{ label: "Yes please", value: "Yes" }, { label: "I do not confirm", value: "No", tooltipText: "Why" }]);
    expect(mergeEditedChoices(["Yes please", "I don't confirm"], plain)[1]).toEqual({ label: "I don't confirm", value: "No", tooltipText: "Why" });
  });

  it("keeps the old value of a reworded choice that stored only its wording", () => {
    const unvalued = readStoredChoices([{ label: "Catalist" }]);
    expect(mergeEditedChoices(["Catalist board"], unvalued)).toEqual([{ label: "Catalist board", value: "Catalist" }]);
  });

  it("gives a new choice its own value when a reworded choice already holds that text", () => {
    const reworded = readStoredChoices([{ label: "Never", value: "No" }]);
    expect(mergeEditedChoices(["Never", "No"], reworded)[1]).toEqual({ label: "No", value: "No 2" });
  });

  it("drops the flags when both lines are replaced", () => {
    expect(mergeEditedChoices(["Ask", "Post"], entries)).toEqual([
      { label: "Ask", value: "Ask" },
      { label: "Post", value: "Post" },
    ]);
  });

  it("keeps all-string choices as strings", () => {
    const plain = readStoredChoices(["Ordinary", "Preference shares"]);
    expect(mergeEditedChoices(["Ordinary", "Preferred"], plain)).toEqual(["Ordinary", "Preferred"]);
  });

  it("does not change its inputs", () => {
    const lines = ["I agree", "Send updates"];
    const before = JSON.stringify({ lines, originals });
    mergeEditedChoices(lines, entries);
    expect(JSON.stringify({ lines, originals })).toBe(before);
  });
});

describe("matchStoredValue", () => {
  it("returns an exact match", () => {
    expect(matchStoredValue("MB", ["MB", "CT"])).toBe("MB");
  });

  it("returns the stored value with its spaces when the answer is trimmed", () => {
    expect(matchStoredValue("MB", [" MB "])).toBe(" MB ");
  });

  it("returns null for an unknown value", () => {
    expect(matchStoredValue("XX", ["MB"])).toBeNull();
  });

  it("returns null for a blank answer", () => {
    expect(matchStoredValue("  ", ["MB", " "])).toBeNull();
  });
});
