import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import { buildEditorExtensions } from "./editor-extensions";
import { tokenDecorations } from "./token-decorations";

const TEXT = "To {{company.name}} and {{> zz_terms}}.";
const editor = new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: TEXT }] }] } });
// The names shown for the codes, with the cursor before the letter at this place; null for a code shown as it is.
const names = (at: number, focused = true) => {
  const { doc } = editor.state;
  let start = 0;
  doc.descendants((node, pos) => void (node.isText && (start = pos)));
  const state = { doc, selection: TextSelection.create(doc, start + at) };
  return tokenDecorations(state, focused).find().map((one) => (one as unknown as { type: { attrs: Record<string, string> } }).type.attrs["data-label"] ?? null);
};

describe("the fields in a template's text", () => {
  it("show their plain name, and a partial its code", () => {
    expect(names(0)).toEqual([expect.stringMatching(/^company name$/i), null]);
  });

  it("show the code while the cursor touches it, from edge to edge, and only in the text that has the focus", () => {
    const [from, to] = [TEXT.indexOf("{{"), TEXT.indexOf("}}") + 2];
    for (let at = 0; at <= TEXT.length; at += 1) expect(names(at)[0] === null).toBe(at >= from && at <= to);
    expect(names(from + 1, false)[0]).not.toBeNull();
  });
});
