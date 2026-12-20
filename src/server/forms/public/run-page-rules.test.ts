import { describe, expect, it } from "vitest";
import { runPageRules } from "./run-page-rules";
import type { RuleControl } from "./read-rule-answers";

interface Wrapper {
  key: string;
  hidden: boolean;
  disabled: boolean;
  getAttribute(name: string): string | null;
}

const wrapper = (key: string): Wrapper => ({ key, hidden: false, disabled: false, getAttribute: (name) => (name === "data-rule-key" ? key : null) });
const radio = (entry: number, value: string, checked: boolean): RuleControl => ({ name: `answer:kind#${entry}`, type: "radio", value, checked });

// The page as it runs: field rules, then entry rules, on one set of controls and wrappers.
function page(corp: [string, string]) {
  const controls: RuleControl[] = [
    { name: "repeat:dirs", type: "hidden", value: "2" },
    radio(0, "Individual", false), radio(0, "Corporate", true),
    radio(1, "Individual", true), radio(1, "Corporate", false),
    { name: "answer:corp#0", type: "text", value: corp[0] },
    { name: "answer:corp#1", type: "text", value: corp[1] },
  ];
  const wrappers = [wrapper("corp#0"), wrapper("corp#1"), wrapper("note")];
  const root = {
    querySelectorAll: (selector: string) => (selector === "input, select, textarea" ? controls : selector === "fieldset[data-rule-key]" ? wrappers : []),
    querySelector: () => null,
    createOption: (value: string, label: string) => ({ value, label }),
  };
  return { root, wrappers };
}

const fields = [
  { key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start" },
  { key: "kind", type: "SINGLE_CHOICE" },
  { key: "corp", type: "SHORT_TEXT", condition: { fieldKey: "kind", equals: "Corporate" } },
  { key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" },
  { key: "note", type: "SHORT_TEXT", condition: { fieldKey: "corp", equals: "Acme" } },
];
const sections = [{ startKey: "dirs", fields: fields.slice(1, 3) }];

describe("runPageRules", () => {
  it("keeps a question hidden in an entry whose own rule hides it, after the whole sequence the page runs", () => {
    const { root, wrappers } = page(["Zed", "Old"]);
    runPageRules(root, { fields, keptKeys: [], sections, dropdowns: [] });
    expect(wrappers.map((w) => [w.key, w.hidden, w.disabled])).toEqual([
      ["corp#0", false, false],
      ["corp#1", true, true],
      ["note", true, true],
    ]);
  });

  it("shows an outside question when an entry that shows the question holds the value", () => {
    const { root, wrappers } = page(["Acme", "Old"]);
    runPageRules(root, { fields, keptKeys: [], sections, dropdowns: [] });
    expect(wrappers.find((w) => w.key === "note")!.hidden).toBe(false);
    expect(wrappers.find((w) => w.key === "corp#1")!.hidden).toBe(true);
  });

  it("gives the entry rules the answers saved on other pages", () => {
    const outside = [
      { key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start" },
      { key: "corp", type: "SHORT_TEXT", condition: { fieldKey: "elsewhere", equals: "Yes" } },
      { key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" },
    ];
    const run = (known: Record<string, unknown>) => {
      const { root, wrappers } = page(["A", "B"]);
      runPageRules(root, { fields: outside, keptKeys: [], known, sections: [{ startKey: "dirs", fields: outside.slice(1, 2) }], dropdowns: [] });
      return wrappers.slice(0, 2).map((w) => w.hidden);
    };
    expect(run({ elsewhere: "Yes" })).toEqual([false, false]);
    expect(run({ elsewhere: "No" })).toEqual([true, true]);
  });
});
