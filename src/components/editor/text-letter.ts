import { Extension, getStyleProperty } from "@tiptap/core";
import { Plugin, type EditorState } from "@tiptap/pm/state";
import { DOCUMENT_FONTS } from "@/lib/templates/letter/document-fonts";
import { fontKeyOf } from "@/lib/templates/letter/font-key-of";
import { fontSizeCss } from "@/lib/templates/letter/font-size-css";
import { isFontKey } from "@/lib/templates/letter/is-font-key";
import { letterDecorations } from "./letter-decorations";
import { settlePastedLetter } from "./settle-pasted-letter";

// The font and size of words, on the textStyle mark: the font as its key in our list, the size as CSS. Anything else is not read, not drawn and
// not pasted, so the editor holds only what the server keeps.
// follows: whether a paragraph takes the look its words share, as it does when it prints (letter-rule.ts).
export const TextLetter = Extension.create<{ follows: boolean }>({
  name: "textLetter",
  addOptions: () => ({ follows: true }),
  addGlobalAttributes() {
    return [
      {
        types: ["textStyle"],
        attributes: {
          fontFamily: {
            default: null,
            parseHTML: (element) => fontKeyOf(getStyleProperty(element, "font-family") ?? ""),
            renderHTML: ({ fontFamily }) => (isFontKey(fontFamily) ? { style: "font-family:" + DOCUMENT_FONTS[fontFamily].stack } : {}),
          },
          fontSize: {
            default: null,
            parseHTML: (element) => fontSizeCss(getStyleProperty(element, "font-size")),
            renderHTML: ({ fontSize }) => (fontSizeCss(fontSize) ? { style: "font-size:" + fontSize } : {}),
          },
          // A size from before there was a list, which never printed (read-letter.ts). Kept, so that an older text is saved as it was.
          unprinted: { default: null, rendered: false, parseHTML: () => null },
        },
      },
    ];
  },
  addProseMirrorPlugins() {
    return [new Plugin({ props: { ...(this.options.follows ? { decorations: (state: EditorState) => letterDecorations(state.doc) } : {}), transformPastedHTML: (html) => settlePastedLetter(html) } })];
  },
});
