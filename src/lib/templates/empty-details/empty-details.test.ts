import { describe, expect, it } from "vitest";
import { findBlanks } from "@/lib/live-doc/find-blanks";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { missingPersonFields } from "@/server/generation/repeats/missing-person-fields";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { mayBeEmpty } from "./may-be-empty";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (hides: boolean, ...lines: string[]): TiptapNode => ({
  type: "doc", ...(hides ? { attrs: { emptyDetails: "nothing" } } : {}),
  content: [{ type: "oakSection", attrs: { ...newSectionAttrs("s1", "ZZ people", "on"), repeat: "directors" }, content: lines.map(line) }, line("Dated {{custom.signed}}.")],
});
const DATA = { "repeat.directors": [{ key: "1", values: { "director.name": "ZZ Ang", "director.address": "" } }, { key: "2", values: { "director.name": "", "director.address": "1 ZZ Lane" } }] };
const LINES = ["{{director.name}} of {{director.address}}.", "{{director.address}}"];
const bodyOf = (html: string) => html.slice(html.indexOf("<main>") + 6, html.indexOf("</main>")).replace(/<span class="tpl-missing"[^>]*>(.*?)<\/span>/g, "[$1]").replace(/<(?!br|\/?p\b)[^>]*>/g, "").replace(/\n/g, "");

describe("a detail a listed person does not have", () => {
  it("prints nothing in a template made from a Word file, where the name and the document's own fields are still asked for", () => {
    const template = doc(true, ...LINES);
    const live = makeLiveExample(template, DATA);
    for (const html of [renderTemplateHtml({ contentJson: template, data: DATA, partials: [] }), "<main>" + renderLiveHtml(live) + "</main>"]) {
      expect(bodyOf(html)).toMatch(/^<p>ZZ Ang of \.<\/p><p><br><\/p><p>\[[^\]]+\] of 1 ZZ Lane\.<\/p><p>1 ZZ Lane<\/p><p>Dated \[[^\]]+\]\.<\/p>$/);
    }
    // What keeps it from being finalised.
    expect(findBlanks(live).map(({ key, person }) => [key, person?.key ?? null])).toEqual([["name", "2"], ["custom.signed", null]]);
    expect(missingPersonFields(template, [{ id: "s1", on: true }], DATA, new Map())).toEqual(["director.name"]);
  });

  it("is marked, and has to be filled, in every other template", () => {
    const template = doc(false, ...LINES);
    const live = makeLiveExample(template, DATA);
    for (const html of [renderTemplateHtml({ contentJson: template, data: DATA, partials: [] }), "<main>" + renderLiveHtml(live) + "</main>"]) {
      expect(bodyOf(html)).toMatch(/^<p>ZZ Ang of \[[^\]]+\]\.<\/p><p>\[[^\]]+\]<\/p>/);
    }
    expect(findBlanks(live)).toHaveLength(4);
    expect(missingPersonFields(template, [{ id: "s1", on: true }], DATA, new Map())).toEqual(["director.address", "director.name"]);
  });

  it("is never the name, nor all of a resolution", () => {
    const other = (text: string) => () => text;
    expect(["director.name", "item.name", "company.address", "custom.note", "today"].map((key) => mayBeEmpty(key, other("")))).toEqual([false, false, true, true, false]);
    expect(["resolution.heading", "resolution.wording"].map((key) => [mayBeEmpty(key, other("ZZ")), mayBeEmpty(key, other(" "))])).toEqual([[true, false], [true, false]]);
  });
});
