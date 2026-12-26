import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { blockText } from "@/lib/templates/block-text";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { htmlAsSection } from "./html-as-section";

const words = (node: TiptapNode) => blockText(node).replace(/\s+/g, " ").trim();
const body = (html: string) => htmlAsSection(html)?.content?.[0]?.content;

describe("htmlAsSection", () => {
  it("is one section that is always on, with headings, lists, tables, looks and fields", () => {
    const made = htmlAsSection('<h1 style="text-align:center">ZZ <b>Letter</b></h1>\n<p>Dear {{company.name}},<br>ZZ &amp; more&nbsp;now</p><ul><li>one</li><li><p>two</p></li></ul><table><tbody><tr><th colspan="2">A</th></tr><tr><td>b</td><td></td></tr></tbody></table><div>loose <em>words</em></div>')!;
    expect(made.content).toHaveLength(1);
    expect(made.content![0]!.attrs).toMatchObject({ id: "text_1", title: "Main text", use: "required", rule: null });
    const [heading, first, list, table, last] = made.content![0]!.content!;
    expect(heading).toEqual({ type: "heading", attrs: { level: 1, textAlign: "center" }, content: [{ type: "text", text: "ZZ " }, { type: "text", text: "Letter", marks: [{ type: "bold" }] }] });
    expect(first!.content).toEqual([{ type: "text", text: "Dear {{company.name}}," }, { type: "hardBreak" }, { type: "text", text: "ZZ & more\u00a0now" }]);
    expect(list!.content!.map(words)).toEqual(["one", "two"]);
    expect(table!.content!.map((row) => row.content!.map((cell) => [cell.type, cell.attrs?.colspan ?? 1]))).toEqual([[["tableHeader", 2]], [["tableCell", 1], ["tableCell", 1]]]);
    expect(words(last!)).toBe("loose words");
    expect(renderTemplateBody(made, {}, new Map(), "source")).toContain("<strong>Letter</strong>");
  });

  it("is null for what it can't keep, so that nothing is lost in silence", () => {
    for (const html of ['<p>ZZ <img src="data:image/png;base64,AA"></p>', "<p>ZZ</p><svg><text>drawn</text></svg>", '<p>ZZ <input value="typed"></p>', "<p>{{#each officers as officer}}</p><p>ZZ</p>"]) expect(htmlAsSection(html), html).toBeNull();
    for (const blank of ["", " <p>&nbsp;</p>"]) expect(htmlAsSection(blank)).toBeNull();
    expect(body("<style>p{}</style><p>ZZ</p>")).toHaveLength(1);
  });

  it("keeps every word of any nesting it takes, in order", () => {
    const text = fc.constantFrom("ZZ", "one two", "a &lt; b", " ", "{{company.name}}", "é");
    const tag = fc.constantFrom("p", "div", "span", "b", "i", "u", "h2", "h5", "ul", "ol", "li", "blockquote", "table", "tr", "td", "section", "font", "a", "pre", "center", "dl", "dt");
    const { html } = fc.letrec<{ html: string }>((tie) => ({ html: fc.oneof({ depthSize: "small" }, text, fc.tuple(tag, fc.array(tie("html"), { maxLength: 4 })).map(([name, all]) => "<" + name + ">" + all.join("") + "</" + name + ">")) }));
    let made = 0;
    fc.assert(
      fc.property(fc.array(html, { minLength: 1, maxLength: 5 }), (all) => {
        const read = htmlAsSection(all.join(""));
        if (!read) return;
        made += 1;
        const given = all.join("").replace(/<[^>]*>/g, "").replaceAll("&lt;", "<").replace(/\s+/g, "");
        expect(blockText(read).replace(/\s+/g, "")).toBe(given);
      }),
      { numRuns: 500 },
    );
    expect(made).toBeGreaterThan(350);
  });
});
