import { describe, expect, it } from "vitest";
import { blankHiddenEntries } from "./blank-hidden-entries";
import { readRepeatSections } from "./read-repeat-sections";

const fields = [
  { key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start" },
  { key: "kind", type: "SINGLE_CHOICE" },
  { key: "corp", type: "SHORT_TEXT", condition: { fieldKey: "kind", equals: "Corporate" } },
  { key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" },
];

describe("blankHiddenEntries", () => {
  it("empties the slot a rule hides in an entry, leaves the rest, and does not change the input", () => {
    const answers = { kind: ["Corporate", "Individual"], corp: ["Acme", "Zed"] };
    const out = blankHiddenEntries(readRepeatSections(fields), answers);
    expect(out.corp).toEqual(["Acme", ""]);
    expect(answers.corp).toEqual(["Acme", "Zed"]);
  });
});
