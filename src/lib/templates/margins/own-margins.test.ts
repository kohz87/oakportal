import fc from "fast-check";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { buildDocx } from "@/lib/docx/build-docx";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { editedDocumentHtml } from "@/server/generation/edited-document-html";
import { readEditableHtml } from "@/server/generation/read-editable-html";
import { versionMargins } from "@/server/generation/versions/version-margins";
import { prepareTemplateWrite } from "@/server/templates/prepare-template-write";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { newSectionAttrs } from "../sections/new-section-attrs";
import { describeMargins } from "./describe-margins";
import { marginsInPage } from "./margins-in-page";
import { ownMarginsOf } from "./own-margins-of";

const side = fc.integer({ min: 0, max: 10_000 }).map((hundredths) => hundredths / 100);
const margins = fc.record({ top: side, right: side, bottom: side, left: side });
const docOf = (attrs: object | undefined, text = "ZZ"): TiptapNode => ({ type: "doc", ...(attrs ? { attrs } : {}), content: [{ type: "oakSection", attrs: newSectionAttrs("s1", "ZZ", "on"), content: [{ type: "paragraph", content: [{ type: "text", text }] }] }] }) as TiptapNode;

describe("page margins of a template's own", () => {
  it("are kept from the template to its page, its live document, an edited page, History and the Word file", async () => {
    await fc.assert(fc.asyncProperty(margins, async (own) => {
      const stored = prepareTemplateWrite(docOf({ margins: own })).contentJson as TiptapNode;
      expect(ownMarginsOf(stored)).toEqual(own);
      const html = renderTemplateHtml({ contentJson: stored, data: {}, partials: [] });
      expect(marginsInPage(html)).toEqual(own);
      expect(marginsInPage(editedDocumentHtml(html, readEditableHtml(html) + "<p>ZZ edited</p>").content)).toEqual(own);
      const live = makeLiveExample(stored, {});
      expect(ownMarginsOf(live.doc)).toEqual(own);
      expect(renderLiveHtml(live)).toContain("ZZ");
      expect([versionMargins({ content: html, contentJson: null }), versionMargins({ content: null, contentJson: live.doc })]).toEqual([own, own]);
      const word = await buildDocx({ title: "ZZ", pageSize: "A4", margins: { top: 25, right: 20, bottom: 25, left: 20 }, textMargins: marginsInPage(html), headerHtml: "", footerHtml: "", bodyHtml: readEditableHtml(html) });
      const xml = await (await JSZip.loadAsync(word)).file("word/document.xml")!.async("string");
      for (const name of ["top", "right", "bottom", "left"] as const) expect(Math.abs(Number(new RegExp("<w:pgMar[^>]* w:" + name + '="(\\d+)"').exec(xml)![1]) - (own[name] * 1440) / 25.4)).toBeLessThanOrEqual(1);
    }), { numRuns: 40 });
  });

  it("are refused outside their limits, and a page has none that only talks of them", () => {
    for (const wrong of [{ top: -1, right: 20, bottom: 20, left: 20 }, { top: 101, right: 20, bottom: 20, left: 20 }, { top: 20.123, right: 20, bottom: 20, left: 20 }, { top: 20 }, "20mm"]) expect(ownMarginsOf(docOf({ margins: wrong }))).toBeNull();
    const talk = "}main{--oak-margins:1 2 3 4}</style><style>main{--oak-margins:1 2 3 4}";
    expect(marginsInPage(renderTemplateHtml({ contentJson: docOf(undefined, talk), data: {}, partials: [] }))).toBeNull();
    expect(marginsInPage("<p>" + talk + "</p>")).toBeNull();
    expect([describeMargins(null), describeMargins({ top: 25.4, right: 25.4, bottom: 25.4, left: 25.4 }), describeMargins({ top: 1, right: 2, bottom: 3, left: 4 })]).toEqual(["The workspace's", "25.4 mm all round", "1 mm top, 2 mm right, 3 mm bottom, 4 mm left"]);
  });
});
