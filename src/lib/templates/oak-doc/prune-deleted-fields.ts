import { Element, type ChildNode, type ParentNode } from "domhandler";
import { childNamed } from "./child-named";
import { elementText } from "./element-text";
import { findDescendants } from "./find-descendants";
import { sdtPropertyVal } from "./sdt-property-val";
import { setTextValue } from "./set-text-value";
import { unwrapSdt } from "./unwrap-sdt";

const PROMPT = /^(?:Click here to enter text\.?\s*)+$/i;

// Clears fields that were deleted in the editor, as Oakcloud does before it fills a template: a field control that still shows
// Word's placeholder state, is empty, or holds only "Click here to enter text." is not a live field. Its text is dropped and the
// control removed. Condition blocks, repeating sections and signature markers are left alone. Returns how many were removed.
export function pruneDeletedFields(root: ParentNode): number {
  let removed = 0;
  for (const sdt of findDescendants(root, "w:sdt")) {
    const tag = sdtPropertyVal(sdt, "tag");
    if (!tag || tag.startsWith("oakdoc.") || tag.startsWith("repeat.") || tag === "resolution.items" || tag.startsWith("agreement.serviceSections") || !sdt.parent) continue;
    const content = childNamed(sdt, "w:sdtContent");
    const text = content ? elementText(content).trim() : "";
    const hasPicture = content ? ["w:drawing", "w:pict", "w:object"].some((name) => findDescendants(content, name).length > 0) : false;
    const emptied = !content || (text === "" && !hasPicture);
    const showingPlaceholder = childNamed(childNamed(sdt, "w:sdtPr"), "w:showingPlcHdr") !== undefined;
    if (!showingPlaceholder && !emptied && !PROMPT.test(text)) continue;
    const parent: ParentNode = sdt.parent;
    if (content) for (const node of findDescendants(content, "w:t")) setTextValue(node, "");
    unwrapSdt(sdt);
    // A table cell must keep a paragraph, or Word rejects the file.
    if (parent instanceof Element && parent.name === "w:tc" && childNamed(parent, "w:p") === undefined) {
      const paragraph = new Element("w:p", {});
      paragraph.parent = parent;
      parent.children.push(paragraph as ChildNode);
    }
    removed += 1;
  }
  return removed;
}
