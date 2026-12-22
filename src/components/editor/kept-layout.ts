import { Extension } from "@tiptap/core";
import { NUMBER_STEP_PT } from "@/lib/templates/numbering/number-styles";
import { readKeptStyle } from "./read-kept-style";

const TYPES = ["paragraph", "heading", "bulletList", "orderedList", "blockquote", "codeBlock", "horizontalRule", "table"];

// Lets a made document keep its page breaks and the place of its numbered clauses while it is edited: without this the editor would drop
// them at the first save. A new paragraph made with Enter stays moved in, but takes neither the page break nor the hanging first line.
export const KeptLayout = Extension.create({
  name: "keptLayout",
  addGlobalAttributes() {
    return [
      {
        types: TYPES,
        attributes: {
          newPage: {
            default: false,
            keepOnSplit: false,
            parseHTML: (element) => readKeptStyle(element.getAttribute("style")).newPage,
            renderHTML: ({ newPage }) => (newPage ? { style: "break-before:page" } : {}),
          },
          indentPt: {
            default: 0,
            parseHTML: (element) => readKeptStyle(element.getAttribute("style")).indentPt,
            renderHTML: ({ indentPt }) => (indentPt ? { style: "margin-left:" + indentPt + "pt" } : {}),
          },
          hanging: {
            default: false,
            keepOnSplit: false,
            parseHTML: (element) => readKeptStyle(element.getAttribute("style")).hanging,
            renderHTML: ({ hanging }) => (hanging ? { style: "text-indent:-" + NUMBER_STEP_PT + "pt" } : {}),
          },
        },
      },
    ];
  },
});
