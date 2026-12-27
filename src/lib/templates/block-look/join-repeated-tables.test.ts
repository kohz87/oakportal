import { describe, expect, it } from "vitest";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const table = (...rows: string[][]): TiptapNode => ({ type: "table", content: rows.map((cells) => ({ type: "tableRow", content: cells.map((text) => ({ type: "tableCell", attrs: { colspan: 1, rowspan: 1, colwidth: null }, content: [line(text)] })) })) });
const section = (id: string, repeat: string | null, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), repeat }, content });
const DATA = { "repeat.directors": ["ZZ Ang", "ZZ Lim", "ZZ Tan"].map((name, at) => ({ key: "officer:" + at, values: { "director.name": name, "director.role": "ZZ Role" } })) };
const [HEAD, ROW, TOTAL] = [table(["Name", "Role"]), table(["{{director.name}}", "{{director.role}}"]), table(["Total", "ZZ"])];
const OWN = table(["Name", "{{director.name}}"], ["Role", "{{director.role}}"]);

describe("tables made in the editor that repeat", () => {
  it.each<[string, number, TiptapNode[]]>([
    ["a table for each person is one", 1, [section("r", "directors", OWN)]],
    ["a row for each person goes on under its head and over its total", 1, [section("a", null, HEAD), section("r", "directors", ROW), section("z", null, TOTAL)]],
    ["words between them keep them apart", 4, [section("a", null, HEAD), section("r", "directors", line("{{director.name}}"), ROW)]],
    ["two that nothing repeats stay two", 2, [section("a", null, HEAD), section("b", null, TOTAL)]],
    ["one with other columns stays by itself", 2, [section("a", null, table(["ZZ", "ZZ", "ZZ"])), section("r", "directors", ROW)]],
    ["a whole table for each person does not go on under another", 2, [section("a", null, HEAD), section("r", "directors", OWN)]],
    ["two different tables of a person stay apart", 6, [section("r", "directors", OWN, table(["{{director.role}}", "ZZ"]))]],
    // Regression: they printed as one table.
    ["a longer table above or below that is not its head or total stays by itself", 3, [section("a", null, table(["Bank", "ZZ"], ["Currency", "ZZ"])), section("r", "directors", ROW), section("z", null, table(["Paid by", "ZZ"], ["Paid on", "ZZ"]))]],
  ])("%s, in the template's PDF as in a document", (_how, count, content) => {
    const doc: TiptapNode = { type: "doc", attrs: { letter: "now" }, content };
    for (const html of [renderTemplateHtml({ contentJson: doc, data: DATA, partials: [] }), renderLiveHtml(makeLiveExample(doc, DATA))]) {
      expect(html.match(/<table/g)).toHaveLength(count);
      if (JSON.stringify(content).includes("{{")) for (const name of ["ZZ Ang", "ZZ Lim", "ZZ Tan"]) expect(html).toContain(name);
    }
  });
});
