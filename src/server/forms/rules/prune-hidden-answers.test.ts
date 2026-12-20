import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { pruneHiddenAnswers, type RuleField } from "./prune-hidden-answers";
import { viewHiddenKeys } from "./view-hidden-keys";

const plain = (key: string, extra: Partial<RuleField> = {}): RuleField => ({ key, type: "SHORT_TEXT", ...extra });
const equalsRule = (fieldKey: string, value: string) => ({ fieldKey, operator: "equals", value });

describe("pruneHiddenAnswers", () => {
  it("removes the answer of a hidden question and never changes the input", () => {
    const fields = [plain("a"), plain("b", { condition: equalsRule("a", "yes") })];
    const input = { a: "no", b: "text" };
    const result = pruneHiddenAnswers(fields, input);
    expect(result.answers).toEqual({ a: "no" });
    expect(result.hidden).toEqual(new Set(["b"]));
    expect(input).toEqual({ a: "no", b: "text" });
  });

  it("hides a question once the answer it depends on has been removed", () => {
    const fields = [plain("a"), plain("b", { condition: equalsRule("a", "yes") }), plain("c", { condition: equalsRule("b", "x") })];
    const result = pruneHiddenAnswers(fields, { a: "no", b: "x", c: "y" });
    expect(result.answers).toEqual({ a: "no" });
    expect(result.hidden).toEqual(new Set(["b", "c"]));
  });

  it("follows a rule that points at a later question", () => {
    const fields = [plain("x", { condition: equalsRule("y", "on") }), plain("y")];
    expect(pruneHiddenAnswers(fields, { y: "on", x: "ok" }).hidden.has("x")).toBe(false);
    expect(pruneHiddenAnswers(fields, { y: "off", x: "ok" }).hidden.has("x")).toBe(true);
  });

  it("hides only a page break whose rule fails, and keeps the question after it", () => {
    const fields = [
      plain("a"),
      { key: "pb", type: "PAGE_BREAK", inputType: null, condition: equalsRule("a", "yes") },
      plain("q"),
    ];
    const result = pruneHiddenAnswers(fields, { a: "no", q: "value" });
    expect(result.hidden).toEqual(new Set(["pb"]));
    expect(result.answers).toEqual({ a: "no", q: "value" });
  });

  it("hides a failing repeat section with its end and removes its answers", () => {
    const fields = [
      plain("a"),
      { key: "rs", type: "PAGE_BREAK", inputType: "repeat_start", condition: equalsRule("a", "yes") },
      plain("s1"),
      { key: "re", type: "PAGE_BREAK", inputType: "repeat_end" },
      plain("after"),
    ];
    const result = pruneHiddenAnswers(fields, { a: "no", s1: "x", after: "z" });
    expect(result.hidden).toEqual(new Set(["rs", "s1", "re"]));
    expect(result.answers).toEqual({ a: "no", after: "z" });
  });

  it("ignores the rule on a repeat end", () => {
    const fields = [
      plain("a"),
      { key: "rs", type: "PAGE_BREAK", inputType: "repeat_start" },
      plain("s1"),
      { key: "re", type: "PAGE_BREAK", inputType: "repeat_end", condition: equalsRule("a", "never") },
    ];
    const result = pruneHiddenAnswers(fields, { a: "no", s1: "x" });
    expect(result.hidden.size).toBe(0);
    expect(result.answers).toEqual({ a: "no", s1: "x" });
  });

  it("treats a rule on a missing question as an unanswered question", () => {
    const fields = [
      plain("a"),
      plain("b", { condition: { fieldKey: "gone", operator: "equals", value: "x" } }),
      plain("c", { condition: { fieldKey: "gone", operator: "is_empty" } }),
    ];
    const result = pruneHiddenAnswers(fields, { b: "1", c: "2" });
    expect(result.hidden).toEqual(new Set(["b"]));
    expect(result.answers).toEqual({ c: "2" });
  });

  it("keeps the answers of keys that are not questions on the form", () => {
    const result = pruneHiddenAnswers([plain("a")], { a: "x", stray: "kept" });
    expect(result.answers).toEqual({ a: "x", stray: "kept" });
  });

  it("keeps the answers of a section for staff views", () => {
    const fields = [
      { key: "rs", type: "PAGE_BREAK", inputType: "repeat_start", condition: equalsRule("a", "yes") },
      plain("s1"),
      { key: "re", type: "PAGE_BREAK", inputType: "repeat_end" },
      plain("after"),
    ];
    const keys = viewHiddenKeys(fields, { a: "no", s1: "x" });
    expect(keys.has("s1")).toBe(false);
    expect(keys.has("rs")).toBe(true);
  });

  it("never returns an answer whose question is hidden, and is stable when run again (property)", () => {
    fc.assert(
      fc.property(fc.constantFrom("yes", "no"), fc.array(fc.boolean(), { minLength: 1, maxLength: 6 }), (first, answered) => {
        const fields = [
          plain("k0"),
          ...answered.map((_on, index) => plain("k" + (index + 1), { condition: equalsRule("k0", "yes") })),
        ];
        const answers: Record<string, unknown> = { k0: first, stray: "kept" };
        answered.forEach((on, index) => {
          if (on) answers["k" + (index + 1)] = "v";
        });
        const once = pruneHiddenAnswers(fields, answers);
        for (const key of Object.keys(once.answers)) {
          expect(once.hidden.has(key)).toBe(false);
        }
        expect(once.answers.stray).toBe("kept");
        const twice = pruneHiddenAnswers(fields, once.answers);
        expect(twice.answers).toEqual(once.answers);
      }),
    );
  });
});


describe("pruneHiddenAnswers inside a repeating section", () => {
  const section = [
    { key: "rs", type: "PAGE_BREAK", inputType: "repeat_start" },
    plain("role"),
    plain("detail", { condition: equalsRule("role", "Corporate") }),
    { key: "re", type: "PAGE_BREAK", inputType: "repeat_end" },
  ];

  it("does not judge a question inside a shown section against the whole list of entries", () => {
    // The stored answers are one list per question. Judged as a whole, ["Individual", "Corporate"] would "include" Corporate and
    // show the question for every entry; judged as nothing at all, it would drop the list. Entries are judged one by one elsewhere.
    const result = pruneHiddenAnswers(section, { role: ["Individual", "Individual"], detail: ["x", "y"] });
    expect(result.hidden.has("detail")).toBe(false);
    expect(result.answers.detail).toEqual(["x", "y"]);
  });

  it("still hides every question of a section whose start is hidden, and an unclosed one only up to the next page break", () => {
    const gated = [{ ...section[0]!, condition: equalsRule("a", "yes") }, ...section.slice(1)];
    expect(pruneHiddenAnswers([plain("a"), ...gated], { a: "no", role: ["x"] }).hidden).toEqual(new Set(["rs", "role", "detail", "re"]));
    const open = [{ key: "rs", type: "PAGE_BREAK", inputType: "repeat_start", condition: equalsRule("a", "yes") }, plain("s1"), { key: "pb", type: "PAGE_BREAK" }, plain("after")];
    expect(pruneHiddenAnswers([plain("a"), ...open], { a: "no", s1: ["x"], after: "kept" }).answers).toEqual({ a: "no", after: "kept" });
  });
});

describe("pruneHiddenAnswers: a rule outside a section reads only the entries that show the question", () => {
  const fields = [
    { key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start" },
    { key: "kind", type: "SINGLE_CHOICE" },
    { key: "corp", type: "SHORT_TEXT", condition: { fieldKey: "kind", equals: "Corporate" } },
    { key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" },
    { key: "note", type: "SHORT_TEXT", condition: { fieldKey: "corp", equals: "Acme" } },
  ];
  it("hides the outside question when the value that would show it sits in an entry where the question is hidden", () => {
    // Entry 1's company is hidden (its kind is Individual) though it still holds a value.
    const { hidden } = pruneHiddenAnswers(fields, { kind: ["Corporate", "Individual"], corp: ["Zed", "Acme"], note: "x" });
    expect(hidden.has("note")).toBe(true);
  });
  it("shows it when an entry that shows the question holds the value", () => {
    const { hidden } = pruneHiddenAnswers(fields, { kind: ["Corporate", "Individual"], corp: ["Acme", ""], note: "x" });
    expect(hidden.has("note")).toBe(false);
  });
});
