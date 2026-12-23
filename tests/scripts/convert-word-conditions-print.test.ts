import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { evaluateCondition } from "@/lib/templates/oak-doc/evaluate-condition";
import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import { COMPARISON_VERSION } from "@/lib/templates/oak-doc/to-tiptap/comparison-version";
import type { PrintResult } from "@/lib/templates/oak-doc/to-tiptap/print-comparison-schema";
import { comparePrint } from "../../scripts/migration/convert-word/compare-print";
import { coverConditions } from "../../scripts/migration/convert-word/cover-conditions";
import { printCases } from "../../scripts/migration/convert-word/print-cases";
import { printProblems } from "../../scripts/migration/convert-word/print-problems";
import { printResultText } from "../../scripts/migration/convert-word/print-result-text";
import { canPrintBoth } from "../helpers/can-print-both";
import { convertSample } from "../helpers/convert-sample";
import { printableWord } from "../helpers/printable-word";
import { samePrint } from "../helpers/same-print";
import { wordSample } from "../helpers/word-sample";

const W = wordSample();
const HIGH = '<w:spacing w:before="600"/>';
const is = (field: string, value: string): OakDocCondition => ({ field, operator: "equals", value });

describe("the answers that make conditions hold", () => {
  const field = fc.constantFrom("custom.a", "custom.b", "custom.c");
  const condition = fc.record({ field, operator: fc.constantFrom("equals" as const, "notEquals" as const, "truthy" as const), value: fc.constantFrom("", "one", "two", "three") });

  it("make each hold in one set at least, in as many sets as the field with most values has", () => {
    fc.assert(fc.property(fc.array(condition, { maxLength: 12 }), (conditions) => {
      const values = { "custom.a": "ZZ a", "custom.b": "ZZ b", "custom.c": "ZZ c" };
      const sets = coverConditions(conditions, [{ values, dates: {}, items: {} }]);
      for (const one of conditions) expect([{}, ...sets].some((set) => evaluateCondition(one, { ...values, ...set }))).toBe(true);
      const counts = Object.keys(values).map((name) => new Set(conditions.filter((one) => one.operator === "equals" && one.field === name).map((one) => one.value)).size);
      expect(sets).toHaveLength(Math.max(...counts));
    }));
  });

  it("leave out what holds already, a value that a coded field cannot have, and what is too much", () => {
    const fill = { values: { "custom.a": "", "company.entityType": "ZZ" }, dates: {}, items: { "repeat.shareholders": [{ values: { "shareholder.isCorporate": "Yes" }, dates: {} }] } };
    expect(coverConditions([is("custom.a", ""), is("company.entityType", "Private limited"), is("shareholder.isCorporate", "Yes")], [fill])).toEqual([]);
    expect(coverConditions([is("company.entityType", "PRIVATE_LIMITED"), is("shareholder.isCorporate", "No")], [fill])).toEqual([{ "company.entityType": "PRIVATE_LIMITED", "shareholder.isCorporate": "No" }]);
    expect(coverConditions(Array.from({ length: 30 }, (_one, index) => is("custom.a", "v" + index)), [fill])).toHaveLength(12);
  });
});

describe("what a kept comparison says", () => {
  it("counts only when this comparison found it, and when every conditional part was printed", () => {
    const same = samePrint();
    const problems = (other: Partial<Extract<PrintResult, { cases: unknown }>>) => printProblems({ ...same, ...other } as PrintResult);
    expect(problems({})).toEqual([]);
    for (const comparison of [undefined, COMPARISON_VERSION - 1, COMPARISON_VERSION + 1]) expect(problems({ comparison })).toEqual(["COMPARED_BY_OTHER_VERSION"]);
    expect(problems({ unprinted: 2 })).toEqual(["CONDITION_NOT_PRINTED"]);
    expect(printResultText({ ...same, unprinted: 2 } as PrintResult).at(-1)).toBe("Print: 2 conditional parts printed in none of these cases");
    expect(problems({ oneRefused: true })).toEqual(["ONE_REFUSED"]);
    expect(printProblems(samePrint({ differ: 1 }))).toEqual(["PRINT_DIFFERS"]);
    for (const none of [undefined, { problem: "NO_CHROME" as const }]) expect(printProblems(none)).toEqual(["PRINT_NOT_COMPARED"]);
  });
});

describe.runIf(canPrintBoth())("text that prints only for a certain answer, really printed", () => {
  const conditions = { private: is("company.entityType", "PRIVATE_LIMITED"), other: is("company.entityType", "LIMITED_LIABILITY_PARTNERSHIP"), none: is("custom.note", ""), asked: is("company.name", "") };
  const body = W.p(W.run("ZZ start ") + W.field("company.name")) + Object.keys(conditions).map((name) => W.when(name, W.text("ZZ only " + name, HIGH))).join("") + W.text("ZZ end");

  it.concurrent("is printed once for each value and for a blank, though the field itself is asked for", async () => {
    const bytes = await printableWord(body, { conditions });
    const made = await convertSample(bytes);
    const { cases } = await printCases(bytes, made);
    expect(cases.map((one) => one.answers)).toEqual(["everything filled", "nothing optional filled", "conditional text", "conditional text"]);
    expect(printProblems(await comparePrint(bytes, made))).toEqual([]);
  }, 90_000);

  // Fault 1: this was found equal, for no case printed any of the four.
  it.concurrent("is not found equal when it stands elsewhere than in Word", async () => {
    const bytes = await printableWord(body, { conditions });
    const made = await convertSample(bytes);
    for (const id of Object.keys(conditions).keys()) {
      const doc = structuredClone(made.doc);
      const section = doc.content!.filter((node) => node.attrs?.use !== "required" && node.type === "oakSection")[id]!;
      section.content![0]!.attrs = { ...section.content![0]!.attrs, look: null };
      expect(printProblems(await comparePrint(bytes, { ...made, doc })), String(id)).toEqual(["PRINT_DIFFERS"]);
    }
  }, 90_000);

  it.concurrent("holds the version when no case can print it", async () => {
    const bytes = await printableWord(W.text("ZZ start") + W.when("never", W.text("ZZ only", HIGH)), { conditions: { never: is("company.entityType", "Private limited") } });
    const print = await comparePrint(bytes, await convertSample(bytes));
    expect(print).toMatchObject({ unprinted: 1 });
    expect(printProblems(print)).toEqual(["CONDITION_NOT_PRINTED"]);
  }, 90_000);

  // Fault 2 of the review of round 4.
  it.concurrent("prints people whose details nobody knows, and both refuse a condition on one of them", async () => {
    const list = (inner: string) => W.repeat("repeat.shareholders", W.p(W.field("shareholder.name")) + inner);
    const known = { address: { field: "shareholder.address", operator: "truthy" as const } };
    const plain = await printableWord(list(W.p(W.field("shareholder.address"))) + W.text("ZZ end"));
    const asking = await printableWord(list(W.when("address", W.p(W.field("shareholder.address"), HIGH))) + W.text("ZZ end"), { conditions: known });
    for (const [bytes, times] of [[plain, 1], [asking, 2]] as const) {
      const made = await convertSample(bytes);
      const out = (await printCases(bytes, made)).cases.filter((one) => one.answers === "details left out");
      expect(out).toHaveLength(times);
      expect(out[0]!.fill.items["repeat.shareholders"]!.every(({ values }) => !Object.hasOwn(values, "shareholder.address") && Object.hasOwn(values, "shareholder.name"))).toBe(true);
      const print = await comparePrint(bytes, made);
      expect("cases" in print && print.cases.filter((one) => one.answers === "details left out")).toHaveLength(1);
      expect(printProblems(print)).toEqual([]);
    }
  }, 90_000);

  it.concurrent("tells when only one of the two refuses", async () => {
    const bytes = await printableWord(W.repeat("repeat.shareholders", W.when("address", W.p(W.field("shareholder.name")))) + W.text("ZZ end"), { conditions: { address: { field: "shareholder.address", operator: "truthy" } } });
    const made = await convertSample(bytes);
    const doc = structuredClone(made.doc);
    for (const node of doc.content!) if (node.attrs?.repeat) node.attrs.rule = null;
    expect(printProblems(await comparePrint(bytes, { ...made, doc }))).toContain("ONE_REFUSED");
  }, 90_000);

  // Fault 2: a real document lost the line, and all below it stood higher.
  it.concurrent("keeps an empty line that prints on a condition or for each person", async () => {
    const line = W.text("", '<w:spacing w:before="800"/>');
    const bytes = await printableWord(W.text("ZZ start") + W.when("yes", line) + W.text("ZZ between") + W.repeat("repeat.directors", line) + W.text("ZZ end"), { conditions: { yes: { field: "custom.note", operator: "truthy" } } });
    const made = await convertSample(bytes);
    expect(made.notes).toEqual([]);
    expect(printProblems(await comparePrint(bytes, made))).toEqual([]);
  }, 90_000);
});
