import { describe, expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../tests/helpers/make-live-example";
import { findBlanks } from "./find-blanks";
import { renderLiveHtml } from "./render-live-html";

const sign = (role: string): TiptapNode => ({ type: "oakSignature", attrs: { role, fields: ["signature", "name"] } });
const TEMPLATE: TiptapNode = {
  type: "doc",
  content: [
    { type: "oakSection", attrs: { ...newSectionAttrs("s", "ZZ Directors", "on"), repeat: "directors" }, content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ {{director.role}}" }] }, sign("{{director.role}}")] },
    { type: "oakSection", attrs: newSectionAttrs("t", "ZZ Witness", "on"), content: [sign("Witness for {{zz_bank}}")] },
  ],
};

describe("what somebody signs as, while it is empty", () => {
  // Regression: the draft printed {{director.role}} in the PDF and the Word file until it was filled in.
  it("prints as every other empty field of the document, by its name, and is as blank as before", () => {
    const live = makeLiveExample(TEMPLATE, { "repeat.directors": [{ key: "officer:a", values: { "director.name": "ZZ Ang", "director.role": "" } }] });
    const html = renderLiveHtml(live);
    expect(html).not.toContain("{{");
    expect(html.match(/<span class="tpl-missing">Role<\/span>/g)).toHaveLength(2);
    expect(html).toContain('Witness for <span class="tpl-missing">Zz bank</span>');
    expect(findBlanks(live)).toHaveLength((html.match(/tpl-missing/g) ?? []).length);  });
});
