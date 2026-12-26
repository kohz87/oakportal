import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const text = readFileSync("docs/INVARIANTS.md", "utf8");
const numbers = [...text.matchAll(/^\| (\d+\w*) \|/gm)].map((match) => match[1]);

describe("docs/INVARIANTS.md", () => {
  it("counts its rows right, and gives each its own number", () => {
    const counts = /^Counts: (\d+) invariants\. (.+)$/m.exec(text)!;
    expect(Number(counts[1])).toBe(numbers.length);
    expect([...counts[2].matchAll(/ (\d+)[;.]/g)].reduce((sum, match) => sum + Number(match[1]), 0)).toBe(numbers.length);
    expect(numbers.filter((number, i) => numbers.indexOf(number) !== i)).toEqual([]);
    // Without a gap: what two branches add gets its last numbers where they are joined.
    expect(numbers.map(Number).sort((a, b) => a - b)).toEqual(numbers.map((_, i) => i + 1));
  });
});
