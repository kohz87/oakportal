import { describe, expect, it } from "vitest";
import { parseMarkdown } from "./parse-markdown";
import type { MdBlock, MdInline } from "./markdown-types";

type Table = Extract<MdBlock, { type: "table" }>;
type List = Extract<MdBlock, { type: "list" }>;

const text = (t: string): MdInline => ({ type: "text", text: t });
const plain = (cells: MdInline[][]) => cells.map((c) => c.map((n) => (n.type === "text" ? n.text : n.type)).join(""));

describe("parseMarkdown: tables", () => {
  it("parses a realistic Score answer with a right-aligned amount column", () => {
    const blocks = parseMarkdown("Two clients owe money:\n\n| Company | Outstanding | Due |\n|---|---:|---|\n| Kopi Lane Holdings | S$1,200 | 15 Dec |\n| Tiong Bahru Bakes Pte Ltd | S$860 | 22 Dec |");
    expect(blocks).toHaveLength(2);
    expect(blocks[0]).toEqual({ type: "paragraph", children: [text("Two clients owe money:")] });
    const table = blocks[1] as Table;
    expect(table.type).toBe("table");
    expect(table.align).toEqual([null, "right", null]);
    expect(plain(table.head)).toEqual(["Company", "Outstanding", "Due"]);
    expect(table.rows.map(plain)).toEqual([
      ["Kopi Lane Holdings", "S$1,200", "15 Dec"],
      ["Tiong Bahru Bakes Pte Ltd", "S$860", "22 Dec"],
    ]);
  });

  it("reads left, centre and right alignment", () => {
    const [table] = parseMarkdown("| a | b | c | d |\n|:--|:-:|--:|---|\n| 1 | 2 | 3 | 4 |") as Table[];
    expect(table.align).toEqual(["left", "center", "right", null]);
  });

  it("pads short rows, cuts long rows, and accepts rows without outer pipes", () => {
    const [table] = parseMarkdown("a | b | c\n--|--|--\n1 | 2\n1 | 2 | 3 | 4") as Table[];
    expect(table.rows.map(plain)).toEqual([
      ["1", "2", ""],
      ["1", "2", "3"],
    ]);
  });

  it("keeps bold, italic, code and links inside cells, and an escaped pipe", () => {
    const [table] = parseMarkdown("| Name | Note |\n|---|---|\n| **Kopi** | *late* `x` [site](https://a.test) a\\|b |") as Table[];
    expect(table.rows[0][0]).toEqual([{ type: "strong", children: [text("Kopi")] }]);
    expect(table.rows[0][1].map((n) => n.type)).toEqual(["em", "text", "code", "text", "link", "text"]);
    expect(table.rows[0][1].at(-1)).toEqual(text(" a|b"));
  });

  it("leaves a pipe line with no separator row as a paragraph", () => {
    expect(parseMarkdown("| a | b |\n| 1 | 2 |")).toEqual([{ type: "paragraph", children: [text("| a | b |"), { type: "br" }, text("| 1 | 2 |")] }]);
  });

  it("needs the separator to match the header width", () => {
    expect(parseMarkdown("| a | b |\n|---|").map((b) => b.type)).toEqual(["paragraph"]);
  });

  it("starts a table right after a sentence with no blank line, and ends it at a blank line", () => {
    expect(parseMarkdown("Overdue:\n| a | b |\n|---|---|\n| 1 | 2 |\n\nDone.").map((b) => b.type)).toEqual(["paragraph", "table", "paragraph"]);
  });
});

describe("parseMarkdown: lists", () => {
  it("parses bullets and numbered lists, keeping the start number", () => {
    const [bullets, numbers] = parseMarkdown("- one\n- two\n\n3. three\n4. four") as List[];
    expect(bullets.ordered).toBe(false);
    expect(bullets.items).toHaveLength(2);
    expect(numbers).toMatchObject({ ordered: true, start: 3 });
    expect(numbers.items).toHaveLength(2);
  });

  it("nests by two or more spaces of indent, up to three levels", () => {
    const [list] = parseMarkdown("- a\n  - b\n    - c\n      - d\n- e") as List[];
    expect(list.items).toHaveLength(2);
    const b = list.items[0].children[0];
    expect(b.items).toHaveLength(1);
    const c = b.items[0].children[0];
    // The fourth level is held at the third, as a sibling of c.
    expect(c.items).toHaveLength(2);
    expect(c.items[0].children).toHaveLength(0);
  });

  it("puts bullets under a numbered item", () => {
    const [list] = parseMarkdown("1. First\n   - detail\n2. Second") as List[];
    expect(list.items.map((i) => i.children.length)).toEqual([1, 0]);
    expect(list.items[0].children[0].ordered).toBe(false);
  });

  it("starts a second list when the kind changes, and ends a list at an unindented line", () => {
    expect(parseMarkdown("- a\n1. b").map((b) => b.type)).toEqual(["list", "list"]);
    expect(parseMarkdown("- a\nplain").map((b) => b.type)).toEqual(["list", "paragraph"]);
  });

  it("starts a list right after a sentence, and formats inside items", () => {
    const [p, list] = parseMarkdown("Next steps:\n- **Call** Kopi Lane") as [MdBlock, List];
    expect(p.type).toBe("paragraph");
    expect(list.items[0].content[0]).toEqual({ type: "strong", children: [text("Call")] });
  });

  it("does not treat *emphasis* or a negative number as a list", () => {
    expect(parseMarkdown("*note* this").map((b) => b.type)).toEqual(["paragraph"]);
    expect(parseMarkdown("-5 degrees").map((b) => b.type)).toEqual(["paragraph"]);
  });
});

describe("parseMarkdown: code, quotes, rules, headings", () => {
  it("reads a fenced code block verbatim, with its language, and runs an unclosed one to the end", () => {
    expect(parseMarkdown("```sql\nselect *\n  from t;\n```\nafter")).toEqual([
      { type: "code", lang: "sql", text: "select *\n  from t;" },
      { type: "paragraph", children: [text("after")] },
    ]);
    expect(parseMarkdown("```\n| a | b |\n|---|---|")).toEqual([{ type: "code", lang: "", text: "| a | b |\n|---|---|" }]);
  });

  it("reads blockquotes (nested) and horizontal rules", () => {
    expect(parseMarkdown("> quoted\n> more")).toEqual([{ type: "quote", children: [{ type: "paragraph", children: [text("quoted"), { type: "br" }, text("more")] }] }]);
    expect(parseMarkdown("> a\n>> b")[0]).toMatchObject({ type: "quote" });
    expect(parseMarkdown("a\n\n---\n\n***\n\n_ _ _").map((b) => b.type)).toEqual(["paragraph", "rule", "rule", "rule"]);
  });

  it("reads headings 1 to 6 and drops a closing run of hashes", () => {
    const blocks = parseMarkdown("# One\n## Two ##\n### Three\n#### Four\n###### Six\n####### seven\n#nospace\n# C#");
    expect(blocks.map((b) => (b.type === "heading" ? b.level : b.type))).toEqual([1, 2, 3, 4, 6, "paragraph", 1]);
    expect((blocks[1] as { children: MdInline[] }).children).toEqual([text("Two")]);
    expect((blocks[6] as { children: MdInline[] }).children).toEqual([text("C#")]);
  });

  it("keeps single line breaks inside a paragraph and splits paragraphs at blank lines", () => {
    expect(parseMarkdown("line one\nline two\n\nnext")).toEqual([
      { type: "paragraph", children: [text("line one"), { type: "br" }, text("line two")] },
      { type: "paragraph", children: [text("next")] },
    ]);
  });
});

describe("parseMarkdown: safety", () => {
  it("shows HTML and script strings as text in every block kind", () => {
    const html = '<script>alert(1)</script><img src=x onerror="alert(1)">';
    const blocks = parseMarkdown(["# " + html, html, "- " + html, "> " + html, "| " + html + " | b |\n|---|---|\n| " + html + " | " + html + " |"].join("\n\n"));
    const dump = JSON.stringify(blocks);
    expect(dump).toContain("<script>alert(1)</script>");
    expect(dump).not.toContain('"href"');
    expect(dump).not.toContain('"type":"script"');
  });

  it("never produces a link for javascript:, data: or vbscript: in any block", () => {
    const md = "[a](javascript:alert(1))\n\n- [b](data:text/html,x)\n\n| h | h |\n|---|---|\n| [c](vbscript:x) | [d](JaVaScRiPt:y) |";
    expect(JSON.stringify(parseMarkdown(md))).not.toContain('"link"');
  });
});

describe("parseMarkdown: cost", () => {
  const families: Record<string, string> = {
    stars: "*".repeat(4000),
    unders: "_".repeat(4000),
    mixedEmphasis: "*a _b ".repeat(666),
    brackets: "[".repeat(4000),
    openLinks: "[a](".repeat(1000),
    ticks: "`".repeat(4000),
    varyingTicks: Array.from({ length: 60 }, (_, n) => "`".repeat(n + 1) + "a").join(" ").slice(0, 4000),
    pipes: "|".repeat(4000),
    pipeLines: "|\n".repeat(2000),
    wideTable: ("|" + "a|".repeat(500) + "\n|" + "-|".repeat(500) + "\n" + "|\n".repeat(1000)).slice(0, 4000),
    quotes: "> ".repeat(2000),
    quoteLines: ">\n".repeat(2000),
    indent: " ".repeat(3990) + "- x",
    nestedBullets: Array.from({ length: 400 }, (_, n) => " ".repeat(n % 40) + "- x").join("\n").slice(0, 4000),
    spaces: "a" + " ".repeat(3998) + "b",
    hashes: "#".repeat(4000),
    fences: "```\n".repeat(800),
  };
  // One run first, so the timing below does not include the engine compiling the code.
  parseMarkdown("warm *up* [a](https://a.test) | x |\n|---|");

  for (const [name, input] of Object.entries(families)) {
    it("parses 4000 characters of " + name + " in under 250 ms", () => {
      expect(input.length).toBeLessThanOrEqual(4000);
      const start = performance.now();
      parseMarkdown(input);
      // Linear parsing takes a few ms; the margin is for a loaded machine. Catastrophic backtracking takes seconds.
      expect(performance.now() - start).toBeLessThan(250);
    });
  }
});
