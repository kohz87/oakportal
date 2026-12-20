import { describe, expect, it } from "vitest";
import type { RepeatSection } from "./repeat-types";
import { shiftStoredEntries } from "./shift-stored-entries";

const section: RepeatSection = {
  start: { key: "start", type: "PAGE_BREAK", inputType: "repeat_start" },
  end: { key: "end", type: "PAGE_BREAK", inputType: "repeat_end" },
  startIndex: 0,
  endIndex: 4,
  fields: [
    { key: "nric", type: "SHORT_TEXT" },
    { key: "roles", type: "MULTIPLE_CHOICE" },
  ],
  settings: { minItems: 1, maxItems: null, addLabel: "Add row", itemLabel: null, total: null },
};

describe("shiftStoredEntries", () => {
  it("removes the middle entry in order without mutating input or touching non-section keys", () => {
    const stored = {
      top: "keep",
      nric: ["id-0", "id-1", "id-2"],
      roles: [["Director"], ["Secretary"], ["Shareholder"]],
    };
    const shifted = shiftStoredEntries(stored, section, 1);
    expect(shifted).toEqual({
      top: "keep",
      nric: ["id-0", "id-2"],
      roles: [["Director"], ["Shareholder"]],
    });
    expect(stored.nric).toEqual(["id-0", "id-1", "id-2"]);
  });

  it("leaves legacy scalars, legacy flat multiple-choice lists and out-of-range indices unchanged", () => {
    const legacy = { nric: "id-0", roles: ["Director", "Shareholder"] };
    expect(shiftStoredEntries(legacy, section, 0)).toEqual(legacy);

    const outOfRange = { nric: ["id-0", "id-1"] };
    expect(shiftStoredEntries(outOfRange, section, 5)).toEqual(outOfRange);
    expect(shiftStoredEntries(outOfRange, section, -1)).toEqual(outOfRange);
  });
});
