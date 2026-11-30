import { describe, expect, it } from "vitest";
import { findMarkdownCodeEnd } from "./find-markdown-code-end";
import { parseMarkdown } from "./parse-markdown";
import type { MdBlock, MdInline } from "./markdown-types";

// Each test here fails when the guard it names is removed or loosened: the shapes pin the caps, the growth tests pin the
// memos and scan limits (a guard that is gone makes the cost grow with the square of the length).

type Table = Extract<MdBlock, { type: "table" }>;

function quoteDepth(blocks: readonly MdBlock[]): number {
  return Math.max(0, ...blocks.map((b) => (b.type === "quote" ? 1 + quoteDepth(b.children) : 0)));
}

function inlineDepth(nodes: readonly MdInline[]): number {
  return Math.max(0, ...nodes.map((n) => (n.type === "strong" || n.type === "em" || n.type === "link" ? 1 + inlineDepth(n.children) : 0)));
}

// Four different delimiters, one inside the other (the same one cannot nest in itself): bold, italic, bold-underscore, italic-underscore.
const FOUR = "**a _b *c __d x d__ c* b_ a**";

const row = (cells: number, cell: string) => "|" + (cell + "|").repeat(cells);

describe("parseMarkdown: caps (shape)", () => {
  it("reads at most four nested quotes from 2000 of '> '", () => {
    const depth = quoteDepth(parseMarkdown("> ".repeat(2000)));
    expect(depth).toBeGreaterThan(1);
    expect(depth).toBeLessThanOrEqual(4);
  });

  it("nests bold, italics and links at most four deep, and shows the rest as typed", () => {
    const flat = parseMarkdown(FOUR)[0] as { children: MdInline[] };
    expect(inlineDepth(flat.children)).toBe(4);
    // A link label is one more level: five without the cap, four with it.
    const linked = parseMarkdown("[" + FOUR + "](https://a.test)")[0] as { children: MdInline[] };
    expect(inlineDepth(linked.children)).toBe(4);
  });

  it("makes a table of 20 columns, but leaves 21 columns as a paragraph", () => {
    expect(parseMarkdown(row(20, "a") + "\n" + row(20, "-") + "\n" + row(20, "1"))[0].type).toBe("table");
    expect(parseMarkdown(row(21, "a") + "\n" + row(21, "-") + "\n" + row(21, "1")).map((b) => b.type)).toEqual(["paragraph"]);
  });

  it("keeps at most 200 body rows of a table", () => {
    const md = row(2, "a") + "\n" + row(2, "-") + "\n" + Array.from({ length: 300 }, (_, i) => row(2, String(i))).join("\n");
    const table = parseMarkdown(md)[0] as Table;
    expect(table.rows).toHaveLength(200);
  });
});

describe("link scan limits and the code-span memo (shape)", () => {
  it("does not read a link whose label is over 500 characters or whose address is over 2048", () => {
    const kinds = (md: string) => (parseMarkdown(md)[0] as { children: MdInline[] }).children.map((n) => n.type);
    expect(kinds("[" + "a".repeat(400) + "](https://a.test/)")).toEqual(["link"]);
    expect(kinds("[" + "a".repeat(600) + "](https://a.test/)")).toEqual(["text"]);
    expect(kinds("[a](https://a.test/" + "u".repeat(1900) + ")")).toEqual(["link"]);
    expect(kinds("[a](https://a.test/" + "u".repeat(2100) + ")")).toEqual(["text"]);
  });

  // No input of 4000 characters makes the missing memo measurably slow (each backtick length can fail only once and there are
  // at most ~90 distinct lengths), so the memo is pinned directly: a remembered miss is believed without scanning again.
  it("believes a remembered miss for a backtick run length instead of scanning again", () => {
    const text = "x `` y `` z";
    expect(findMarkdownCodeEnd(text, 4, 2, {})).toBe(7);
    expect(findMarkdownCodeEnd(text, 4, 2, { 2: 3 })).toBe(-1);
    const memo: Record<number, number> = {};
    expect(findMarkdownCodeEnd("a `` b", 4, 2, memo)).toBe(-1);
    expect(memo[2]).toBe(4);
  });
});

describe("parseMarkdown: memos and scan limits (growth)", () => {
  // Input of about n characters made from a repeated unit.
  const families: Record<string, (n: number) => string> = {
    "*a ": (n) => "*a ".repeat(n / 3),
    "**a ": (n) => "**a ".repeat(n / 4),
    "_a ": (n) => "_a ".repeat(n / 3),
    "*a _b ": (n) => "*a _b ".repeat(n / 6),
    "code spans of growing length": (n) => Array.from({ length: n }, (_, k) => "`".repeat(k + 1) + "a").join(" ").slice(0, n),
    "open code spans": (n) => "``a `b ".repeat(n / 7),
    "[ then ](x)": (n) => "[".repeat(n - 4) + "](x)",
    "[a](b ": (n) => "[a](b ".repeat(n / 6),
  };

  const best = (input: string) => {
    let fastest = Infinity;
    for (let run = 0; run < 5; run++) {
      const start = performance.now();
      parseMarkdown(input);
      fastest = Math.min(fastest, performance.now() - start);
    }
    return fastest;
  };

  // One run first, so the timing does not include the engine compiling the code.
  parseMarkdown("warm *up* [a](https://a.test) `x`");

  for (const [name, make] of Object.entries(families)) {
    it("takes about four times as long for 8000 characters of " + name + " as for 2000, not sixteen", () => {
      const small = make(2000);
      const large = make(8000);
      expect(large.length).toBeLessThanOrEqual(8000);
      // Best of five runs of each, so one slow run under load does not count. 8x leaves room for noise around the 4x of linear growth; a quadratic path is 16x. The 15 ms is for timer noise.
      expect(best(large)).toBeLessThan(8 * best(small) + 15);
    });
  }
});
