import { Mark } from "@tiptap/core";
import { NUMBER_STYLE } from "@/lib/templates/numbering/number-styles";

// The number before a clause of a made document. There it is plain text a person may change; this keeps the column it stands in, so that the words
// beside it still line up after a save. What is typed after it is not part of it.
export const NumberMark = Mark.create({
  name: "clauseNumber",
  priority: 1000,
  inclusive: false,
  parseHTML() {
    return [{ tag: "span", getAttrs: (element) => /display:\s*inline-block/i.test(element.getAttribute("style") ?? "") && null }];
  },
  renderHTML() {
    return ["span", { style: NUMBER_STYLE }, 0];
  },
});
