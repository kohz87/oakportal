import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import type { Editor as ReactEditor } from "@tiptap/react";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { strayLinks } from "@/lib/templates/gone/stray-links";
import { strayLinksProblem } from "@/lib/templates/gone/stray-links-problem";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { wholeBlocks } from "../../../tests/helpers/template-doc-arbitraries";
import { buildEditorExtensions } from "./editor-extensions";
import { putLink } from "./put-link";
import { strayLinkPlace } from "./stray-link-place";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const listOf = (content: TiptapNode): TiptapNode => ({ type: "bulletList", content: [{ type: "listItem", content: [content] }] });
const open = (content: TiptapNode[]) => new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content } });
const inSection = (content: TiptapNode[], use: "on" | "off" = "on"): TiptapNode => ({ type: "oakSection", attrs: newSectionAttrs("zz-" + use, "ZZ", use), content });
const SIGN = { name: "sign-off", label: "ZZ Sign-off", heading: "ZZ HEADING" };
const linksTo = (doc: TiptapNode) => strayLinks(doc).filter(({ name }) => name === SIGN.name);

describe("a section of the library put in a text", () => {
  // Regression: in a list it went into the item, which said that the section is missing, and nothing could be published.
  it("stands where it prints, wherever the cursor is, and takes nothing away unless words of a paragraph are selected", () => {
    let after = 0;
    fc.assert(
      fc.property(wholeBlocks, fc.boolean(), fc.nat(), fc.nat(), (blocks, isSection, a, b) => {
        const editor = open(isSection ? [inSection(blocks)] : blocks);
        const { doc } = editor.state;
        const size = doc.content.size;
        editor.view.dispatch(editor.state.tr.setSelection(TextSelection.between(doc.resolve(a % (size + 1)), doc.resolve(b % (size + 1)))));
        const before = doc.textContent;
        const said = putLink(editor as ReactEditor, SIGN);
        const now = editor.getJSON() as TiptapNode;
        expect(linksTo(now)).toEqual([]);
        expect(editor.state.doc.textContent).toContain("{{> sign-off}}");
        if (said !== null) {
          after += 1;
          expect(editor.state.doc.textContent.replace("ZZ HEADING{{> sign-off}}", "")).toBe(before);
          expect(said).toMatch(/^Put after the (list|heading|table|quote|block): a section stands on a line of its own\.$/);
        }
        editor.destroy();
      }),
      { numRuns: 300 },
    );
    expect(after).toBeGreaterThan(20);
  });
});

describe("the place of a link that can't print", () => {
  const stray = fc.constantFrom<TiptapNode>(line("ZZ see {{> zz_terms}} there"), listOf(line("{{> zz_terms}}")), { type: "heading", attrs: { level: 1 }, content: [{ type: "hardBreak" }, { type: "text", text: "{{> zz_terms}}" }] }, line("{{> zz terms}}"), { type: "oakSignature", attrs: { role: "{{> zz_terms}}", fields: ["name"], purpose: null, place: null } });
  it("is found exactly when the text can't be published for one, and is the link that is named", () => {
    fc.assert(
      fc.property(fc.array(fc.oneof({ weight: 3, arbitrary: wholeBlocks }, { weight: 2, arbitrary: stray.map((one) => [one]) }), { minLength: 1, maxLength: 4 }), fc.constantFrom(null, "on" as const, "off" as const), (parts, use) => {
        const editor = open([...(use ? [inSection(parts[0]!, use)] : parts[0]!), ...parts.slice(1).flat()]);
        const place = strayLinkPlace(editor.state.doc);
        const problem = strayLinksProblem(editor.getJSON() as TiptapNode);
        expect(place === null).toBe(problem === null);
        if (place && !place.isBlock) {
          const code = editor.state.doc.textBetween(place.from, place.to);
          expect(code).toMatch(/^\{\{>.*\}\}$/);
          expect(problem).toContain("“" + code.slice(3, -2).trim() + "”");
        }
        editor.destroy();
      }),
      { numRuns: 300 },
    );
  });
});
