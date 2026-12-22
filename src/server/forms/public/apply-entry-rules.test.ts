import { describe, expect, it } from "vitest";
import type { RuleRoot } from "./apply-field-rules";
import { applyEntryRules } from "./apply-entry-rules";
import type { RuleControl } from "./read-rule-answers";

interface Wrapper {
  getAttribute(name: string): string | null;
  hidden: boolean;
  disabled: boolean;
}

// Controls for each entry and one wrapper per entry question, as the rendered page has them.
function fakeForm(controls: RuleControl[], wrapperKeys: string[]) {
  const wrappers: Wrapper[] = wrapperKeys.map((key) => ({
    getAttribute: (name: string) => (name === "data-rule-key" ? key : null),
    hidden: false,
    disabled: false,
  }));
  const root: RuleRoot = {
    querySelectorAll(selector: string) {
      if (selector === "input, select, textarea") return controls;
      if (selector === "fieldset[data-rule-key]") return wrappers;
      return [];
    },
  };
  return { root, wrappers };
}

const text = (name: string, value: string): RuleControl => ({ name, type: "text", value });
const count = (n: number): RuleControl => ({ name: "repeat:dirs", type: "hidden", value: String(n) });

const section = {
  startKey: "dirs",
  fields: [
    { key: "role", type: "DROPDOWN" },
    { key: "share", type: "SHORT_TEXT", condition: { fieldKey: "role", equals: "Corporate" } },
  ],
};

describe("applyEntryRules", () => {
  it("shows a question only in the entry whose role matches its rule", () => {
    const { root, wrappers } = fakeForm(
      [count(2), text("answer:role#0", "Individual"), text("answer:role#1", "Corporate"), text("answer:share#0", "A"), text("answer:share#1", "B")],
      ["share#0", "share#1"],
    );
    applyEntryRules(root, [section], [], []);
    expect(wrappers[0]!.hidden).toBe(true);
    expect(wrappers[0]!.disabled).toBe(true);
    expect(wrappers[1]!.hidden).toBe(false);
  });

  it("hides a question in every entry when a top-level answer fails its rule", () => {
    const topFields = [{ key: "kind", type: "DROPDOWN" }];
    const sectionWithTop = { startKey: "dirs", fields: [{ key: "share", type: "SHORT_TEXT", condition: { fieldKey: "kind", equals: "Shown" } }] };
    const { root, wrappers } = fakeForm([count(2), text("answer:kind", "Hidden"), text("answer:share#0", "A"), text("answer:share#1", "B")], ["share#0", "share#1"]);
    applyEntryRules(root, [sectionWithTop], topFields, []);
    expect(wrappers.map((wrapper) => wrapper.hidden)).toEqual([true, true]);
  });

  it("does nothing when there is no section on the page", () => {
    const { root, wrappers } = fakeForm([text("answer:role", "Corporate")], ["share#0"]);
    applyEntryRules(root, [], [], []);
    expect(wrappers[0]!.hidden).toBe(false);
  });

  it("keeps what one section hides when it works on the next section (two sections)", () => {
    const second = { startKey: "owners", fields: [{ key: "kind", type: "DROPDOWN" }, { key: "reg", type: "SHORT_TEXT", condition: { fieldKey: "kind", equals: "Corporate" } }] };
    const { root, wrappers } = fakeForm(
      [
        count(2),
        { name: "repeat:owners", type: "hidden", value: "1" },
        text("answer:role#0", "Individual"),
        text("answer:role#1", "Corporate"),
        text("answer:kind#0", "Corporate"),
      ],
      ["share#0", "share#1", "reg#0"],
    );
    applyEntryRules(root, [section, second], [], []);
    expect(wrappers[0]!.hidden).toBe(true);
    expect(wrappers[1]!.hidden).toBe(false);
    expect(wrappers[2]!.hidden).toBe(false);
  });

  it("reads an answer saved on another page (known) for an entry question's rule", () => {
    const rule = { startKey: "dirs", fields: [{ key: "share", type: "SHORT_TEXT", condition: { fieldKey: "kind", equals: "Corporate" } }] };
    const run = (known: Record<string, unknown>) => {
      const { root, wrappers } = fakeForm([count(1), text("answer:share#0", "A")], ["share#0"]);
      applyEntryRules(root, [rule], [{ key: "kind", type: "DROPDOWN" }], [], known);
      return wrappers[0]!.hidden;
    };
    expect(run({ kind: "Individual" })).toBe(true);
    expect(run({ kind: "Corporate" })).toBe(false);
  });

  it("lists a section question that no entry shows, and not one that any entry shows", () => {
    const stop = { key: "stop", type: "PARAGRAPH", condition: { fieldKey: "role", equals: "Corporate" } };
    const stopSection = { startKey: "dirs", fields: [section.fields[0]!, stop] };
    const individual = fakeForm([count(2), text("answer:role#0", "Individual"), text("answer:role#1", "Individual")], ["stop#0", "stop#1"]);
    expect([...applyEntryRules(individual.root, [stopSection], [], [])]).toEqual(["stop"]);
    const mixed = fakeForm([count(2), text("answer:role#0", "Individual"), text("answer:role#1", "Corporate")], ["stop#0", "stop#1"]);
    expect([...applyEntryRules(mixed.root, [stopSection], [], [])]).toEqual([]);
  });
  it("a section question that reads a hidden top-level answer ignores that old answer", () => {
    const topFields = [
      { key: "ask", type: "SINGLE_CHOICE" },
      { key: "why", type: "SHORT_TEXT", condition: { fieldKey: "ask", equals: "yes" } },
    ];
    const stopSection = { startKey: "dirs", fields: [{ key: "note", type: "PARAGRAPH", condition: { fieldKey: "why", equals: "x" } }] };
    const run = (ask: string) => {
      const { root } = fakeForm([count(1), text("answer:ask", ask), text("answer:why", "x")], ["note#0"]);
      return applyEntryRules(root, [stopSection], topFields, []);
    };
    expect(run("no").has("note")).toBe(true);
    expect(run("yes").has("note")).toBe(false);
  });
});
