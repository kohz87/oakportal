import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { makeLiveExample } from "../../../tests/helpers/make-live-example";
import { openPoints } from "@/lib/live-doc/open-points";
import { blockText } from "./block-text";
import { renderTemplateBody } from "./render-template-body";
import type { TiptapMark, TiptapNode } from "./tiptap-types";
import { wholeTokens } from "./whole-tokens";

const link = (href: string): TiptapMark => ({ type: "link", attrs: { href } });
const text = (words: string, ...marks: TiptapMark[]): TiptapNode => ({ type: "text", text: words, ...(marks.length > 0 ? { marks } : {}) });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content: [{ type: "paragraph", content }] });
const DATA = { company: { name: "ZZ Kopi Pte. Ltd." } };
const print = (one: TiptapNode) => renderTemplateBody(one, DATA, new Map(), "preview");
const BOLD: TiptapMark = { type: "bold" };

describe("a field whose letters stand in pieces", () => {
  // Regression: "company.name" was taken for a web address, and the field printed as raw braces round a link.
  it("prints its value without a link, and a made document has the field, so nothing is missing", () => {
    const stored = doc(text("ZZ {{"), text("company.name", link("http://company.name")), text("}} pasted"));
    expect(print(stored)).toBe("<p>ZZ ZZ Kopi Pte. Ltd. pasted</p>");
    const live = makeLiveExample(stored, DATA);
    expect(JSON.stringify(live.doc)).not.toMatch(/\{\{|"link"/);
    expect(openPoints(live)).toEqual({ blanks: 0, deadRefs: 0, needs: [] });
  });

  it("keeps the look of its name, and a link somebody gave it, and leaves every other text the same object", () => {
    expect(print(doc(text("{{"), text("company.name", BOLD), text("}}")))).toBe("<p><strong>ZZ Kopi Pte. Ltd.</strong></p>");
    for (const fine of [doc(text("{{company.name}}", link("https://zz.test/kopi"))), doc(text("ZZ "), text("{{company.name}}", BOLD), text(" at "), text("zz.test", link("http://zz.test")))]) expect(wholeTokens(fine)).toBe(fine);
    expect(print(doc(text("{{company.name}}", link("https://zz.test/kopi"))))).toContain('href="https://zz.test/kopi"');
  });

  // Regression: every link went when the braces were split, also a real one, and one on words that are no field.
  it("keeps a real link on any part of it, whether its words are a field or not, and drops only one made from its letters", () => {
    fc.assert(
      fc.property(fc.constantFrom("company.name", "Company Name", "ZZ is no field"), fc.nat(20), fc.nat(20), fc.boolean(), (name, a, b, isReal) => {
        const token = "{{" + name + "}}";
        // A made one is on the name; a real one is wherever somebody put it.
        const [from, to] = isReal ? [a % (token.length - 1), token.length - (b % 2)] : [2, token.length - 2];
        const href = isReal ? "https://zz.test/kopi" : "http://" + name.replace(/ /g, "%20") + "/";
        const pieces = [text(token.slice(0, from)), text(token.slice(from, to), link(href)), text(token.slice(to))].filter((one) => one.text);
        expect(wholeTokens(doc(...pieces))).toEqual(doc(text(token, ...(isReal ? [link(href)] : []))));
      }),
    );
  });

  it("is named beside what is missing when no field has that name, in a made document", () => {
    const live = makeLiveExample(doc(text("ZZ {{"), text("Company Name", link("http://zz.test")), text("}} and {{Company Name}}")), DATA);
    expect(openPoints(live).needs).toEqual(["Write in the text what belongs where it says “{{Company Name}}”."]);
  });

  it("changes no letter, never leaves a field in two pieces or half a link, and does nothing the second time", () => {
    const marks = fc.subarray<TiptapMark>([BOLD, { type: "italic" }, link("http://company.name")]);
    const piece = fc.record({ words: fc.constantFrom("ZZ ", "{{", "}}", "{", "}", "company.name", "company", ".name", " ", "{{company.name}}", "Company Name", "\n"), marks }).map(({ words, marks }) => (words === "\n" ? { type: "hardBreak" } : text(words, ...marks)));
    fc.assert(
      fc.property(fc.array(piece, { minLength: 1, maxLength: 12 }), (content) => {
        const made = wholeTokens(doc(...content));
        expect(blockText(made)).toBe(blockText(doc(...content)));
        expect(wholeTokens(made)).toBe(made);
        const whole = made.content![0]!.content!.filter((one) => one.type === "text");
        expect(whole.flatMap((one) => one.text!.match(/\{\{[^{}]*\}\}/g) ?? [])).toEqual(blockText(made).match(/\{\{[^{}\n]*\}\}/g) ?? []);
        for (const one of whole) if (/\{\{\s*company\.name\s*\}\}/.test(one.text!)) expect(JSON.stringify(one.marks ?? [])).not.toContain("http://company.name");
      }),
    );
  });
});
