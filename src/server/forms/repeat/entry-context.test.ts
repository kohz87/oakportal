import { describe, expect, it } from "vitest";
import { entryContext } from "./entry-context";
import type { RepeatSection } from "./repeat-types";

const section: RepeatSection = {
  start: { key: "start", type: "PAGE_BREAK", inputType: "repeat_start" },
  end: { key: "end", type: "PAGE_BREAK", inputType: "repeat_end" },
  startIndex: 0,
  endIndex: 4,
  fields: [
    { key: "name", type: "SHORT_TEXT" },
    { key: "roles", type: "MULTIPLE_CHOICE" },
  ],
  settings: { minItems: 1, maxItems: null, addLabel: "Add row", itemLabel: null, total: null },
};

describe("entryContext", () => {
  it("replaces section keys with entry N's values and leaves top-level keys untouched", () => {
    const answers = {
      topChoice: ["A", "B"],
      name: ["Ann", "Bo"],
      roles: [["Director"], ["Shareholder"]],
    };
    const ctx = entryContext(section, answers, 1);
    expect(ctx).toEqual({
      topChoice: ["A", "B"],
      name: "Bo",
      roles: ["Shareholder"],
    });
    expect(answers.name).toEqual(["Ann", "Bo"]);
    expect(answers.topChoice).toEqual(["A", "B"]);
  });
});
