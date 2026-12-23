import { Extension } from "@tiptap/core";
import { TEXT_COLOURS } from "@/lib/templates/letter/text-colours";

// The colour of words in a template made from a Word file, on the textStyle mark: only one of our list. The editors of documents have the editor's own colour instead (editor-extensions.ts). Text pasted from elsewhere stays black: only our
// own copies say it.
export const TextInk = Extension.create({
  name: "textInk",
  addGlobalAttributes() {
    return [
      {
        types: ["textStyle"],
        attributes: {
          color: {
            default: null,
            parseHTML: (element) => (TEXT_COLOURS.has(element.dataset.oakInk ?? "") ? element.dataset.oakInk : null),
            renderHTML: ({ color }) => (TEXT_COLOURS.has(color as string) ? { style: "color:" + String(color), "data-oak-ink": String(color) } : {}),
          },
        },
      },
    ];
  },
});
