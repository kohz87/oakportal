import { describe, expect, it } from "vitest";
import { parseMarkdownInline } from "./parse-markdown-inline";

const text = (t: string) => ({ type: "text", text: t });

describe("parseMarkdownInline", () => {
  it("reads bold, italic and code", () => {
    expect(parseMarkdownInline("a **b** __c__ *d* _e_ `f`")).toEqual([
      text("a "),
      { type: "strong", children: [text("b")] },
      text(" "),
      { type: "strong", children: [text("c")] },
      text(" "),
      { type: "em", children: [text("d")] },
      text(" "),
      { type: "em", children: [text("e")] },
      text(" "),
      { type: "code", text: "f" },
    ]);
  });

  it("nests italics inside bold", () => {
    expect(parseMarkdownInline("**big *deal* now**")).toEqual([{ type: "strong", children: [text("big "), { type: "em", children: [text("deal")] }, text(" now")] }]);
  });

  it("keeps stars, underscores and code contents that are not formatting", () => {
    expect(parseMarkdownInline("2 * 3 * 4")).toEqual([text("2 * 3 * 4")]);
    expect(parseMarkdownInline("snake_case_name")).toEqual([text("snake_case_name")]);
    expect(parseMarkdownInline("`**not bold**`")).toEqual([{ type: "code", text: "**not bold**" }]);
    expect(parseMarkdownInline("\\*literal\\*")).toEqual([text("*literal*")]);
    expect(parseMarkdownInline("**unclosed")).toEqual([text("**unclosed")]);
  });

  it("turns a line break into a br and drops the spaces before it", () => {
    expect(parseMarkdownInline("one  \ntwo")).toEqual([text("one"), { type: "br" }, text("two")]);
  });

  it("links only http, https and mailto; anything else stays text", () => {
    expect(parseMarkdownInline("[Score](https://score.example.test/a)")).toEqual([{ type: "link", href: "https://score.example.test/a", children: [text("Score")] }]);
    expect(parseMarkdownInline("[mail](mailto:ops@example.test)")).toEqual([{ type: "link", href: "mailto:ops@example.test", children: [text("mail")] }]);
    expect(parseMarkdownInline('[t](http://example.test "A title")')).toEqual([{ type: "link", href: "http://example.test/", children: [text("t")] }]);
    for (const url of ["javascript:alert(1)", "data:text/html,x", "vbscript:x", "/relative", "JAVASCRIPT:alert(1)"]) {
      const nodes = parseMarkdownInline("[click](" + url + ")");
      expect(nodes.some((n) => n.type === "link")).toBe(false);
      expect(nodes).toEqual([text("[click](" + url + ")")]);
    }
  });

  it("formats inside a link label but never nests a link", () => {
    const [link] = parseMarkdownInline("[**bold** [inner](https://b.test)](https://a.test)");
    expect(link).toMatchObject({ type: "link", href: "https://a.test/" });
    expect(JSON.stringify(link).match(/"link"/g)).toHaveLength(1);
  });

  it("leaves raw HTML as text", () => {
    expect(parseMarkdownInline("<script>alert(1)</script> <b>x</b>")).toEqual([text("<script>alert(1)</script> <b>x</b>")]);
    expect(parseMarkdownInline('<img src=x onerror="alert(1)">')).toEqual([text('<img src=x onerror="alert(1)">')]);
  });
});
