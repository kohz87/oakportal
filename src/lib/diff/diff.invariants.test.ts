import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { diffBlocks } from "./diff-blocks";
import { diffList } from "./diff-list";
import type { BlockLook, DiffBlock } from "./diff-types";
import { diffWords } from "./diff-words";
import { pairBlocks } from "./pair-blocks";
import { splitWords } from "./split-words";

// The compare view shows what a version really says: applying a diff to the old text gives the new one, whatever the texts are.
const WORDS = ["the ", "Company ", "director", " ", "\n", "{{company.name}}", "{{> scope}}", "2027", ",", ".", "董事", "ก", "👩‍⚖️", "\ud800", "don't "];
const sentence = fc.oneof(fc.array(fc.constantFrom(...WORDS), { maxLength: 25 }).map((words) => words.join("")), fc.string({ unit: "binary", maxLength: 30 }));
const block: fc.Arbitrary<DiffBlock> = fc.record({ text: sentence, look: fc.constantFrom<BlockLook>("p", "h1", "li", "row"), format: fc.constantFrom("", "b") });
const blocks = fc.array(block, { maxLength: 12 });
const letters = fc.array(fc.constantFrom("a", "b", "c"), { maxLength: 14 });

describe("diff invariants", () => {
  it("a list diff takes the old list to the new one, in order, with same steps joining equal items, at any limit", () => {
    fc.assert(
      fc.property(letters, letters, fc.integer({ min: 0, max: 30 }), (a, b, limit) => {
        const steps = diffList(a, b, limit);
        expect(steps.filter((step) => step.kind !== "added").map((step) => step.before)).toEqual(a.map((_, index) => index));
        expect(steps.filter((step) => step.kind !== "removed").map((step) => step.after)).toEqual(b.map((_, index) => index));
        for (const step of steps) if (step.kind === "same") expect(a[step.before]).toBe(b[step.after]);
      }),
    );
  });

  it("a list diff has as few changes as possible", () => {
    // The longest common part, worked out the slow, plain way.
    const common = (a: string[], b: string[]): number => {
      const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
      for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) table[i]![j] = a[i - 1] === b[j - 1] ? table[i - 1]![j - 1]! + 1 : Math.max(table[i - 1]![j]!, table[i]![j - 1]!);
      return table[a.length]![b.length]!;
    };
    fc.assert(fc.property(letters, letters, (a, b) => { expect(diffList(a, b).filter((step) => step.kind === "same")).toHaveLength(common(a, b)); }));
  });

  it("the pieces of a text joined together are the text, and a token is never cut", () => {
    fc.assert(fc.property(sentence, (text) => { expect(splitWords(text).join("")).toBe(text); }));
    expect(splitWords("Dear {{contact.name}}, 董事 agreed")).toEqual(["Dear", " ", "{{contact.name}}", ",", " ", "董", "事", " ", "agreed"]);
  });

  it("a word diff holds both texts exactly", () => {
    fc.assert(
      fc.property(sentence, sentence, (before, after) => {
        const parts = diffWords(before, after);
        const join = (without: string) => parts.filter((part) => part.kind !== without).map((part) => part.text).join("");
        expect(join("added")).toBe(before);
        expect(join("removed")).toBe(after);
        expect(parts.every((part) => part.text !== "")).toBe(true);
        if (before === after) expect(parts.every((part) => part.kind === "same")).toBe(true);
      }),
    );
  });

  it("a block diff holds both documents exactly, block by block, and its parts are those blocks' words", () => {
    fc.assert(
      fc.property(blocks, blocks, (before, after) => {
        const rows = diffBlocks(before, after);
        expect(rows.flatMap((row) => row.before ?? [])).toEqual(before);
        expect(rows.flatMap((row) => row.after ?? [])).toEqual(after);
        for (const row of rows) {
          const join = (without: string) => row.parts.filter((part) => part.kind !== without).map((part) => part.text).join("");
          expect(join("added")).toBe(row.before?.text ?? "");
          expect(join("removed")).toBe(row.after?.text ?? "");
          expect(row.kind === "same").toBe(row.before !== null && row.after !== null && row.before.text === row.after.text && !row.formatOnly);
        }
      }),
    );
  });

  it("nothing changed gives only unchanged rows", () => {
    fc.assert(fc.property(blocks, (list) => { expect(diffBlocks(list, structuredClone(list)).every((row) => row.kind === "same")).toBe(true); }));
  });

  it("pairs of blocks rise on both sides", () => {
    fc.assert(
      fc.property(blocks, blocks, (before, after) => {
        const pairs = pairBlocks(before, after);
        for (let index = 1; index < pairs.length; index++) {
          expect(pairs[index]![0]).toBeGreaterThan(pairs[index - 1]![0]);
          expect(pairs[index]![1]).toBeGreaterThan(pairs[index - 1]![1]);
        }
      }),
    );
  });

  it("two long texts with nothing in common still compare, and quickly", () => {
    const text = (word: string) => Array.from({ length: 60_000 }, (_, index) => word + index).join(" ");
    const started = performance.now();
    const parts = diffWords(text("old"), text("new"));
    expect(parts.filter((part) => part.kind !== "added").map((part) => part.text).join("")).toBe(text("old"));
    expect(performance.now() - started).toBeLessThan(10_000);
  });
});
