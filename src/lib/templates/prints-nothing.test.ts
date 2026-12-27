import { expect, it } from "vitest";
import { EMPTY_TEMPLATE_DOC } from "./empty-template-doc";
import { printsNothing } from "./prints-nothing";
import { newSectionAttrs } from "./sections/new-section-attrs";

const of = (contentJson: unknown, content = "", resolutionPreset: unknown = null) => printsNothing({ content, contentJson, resolutionPreset });

it("a template has nothing in it until its first words, field, block or resolutions, also one from before the editor", () => {
  expect([of(EMPTY_TEMPLATE_DOC), of(null), of(null, "<p>&nbsp;</p>")]).toEqual([true, true, true]);
  expect(of({ type: "doc", content: [{ type: "oakSection", attrs: newSectionAttrs("a", "ZZ", "on"), content: [{ type: "paragraph" }] }] })).toBe(true);
  const line = { type: "paragraph", content: [{ type: "text", text: "{{company.name}}" }] };
  expect([of({ type: "doc", content: [line] }), of({ type: "doc", content: [{ type: "horizontalRule" }] }), of(null, "<p>ZZ</p>"), of(EMPTY_TEMPLATE_DOC, "", { items: [] })]).toEqual([false, false, false, false]);
});
