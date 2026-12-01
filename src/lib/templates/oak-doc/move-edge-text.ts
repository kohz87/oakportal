import { Element, type ParentNode } from "domhandler";
import { childNamed } from "./child-named";
import { elementText } from "./element-text";
import { findDescendants } from "./find-descendants";
import { sdtPropertyVal } from "./sdt-property-val";
import { setTextValue } from "./set-text-value";

// Text typed right beside a field's {{tag}} token lands inside its control in the editor, and filling would overwrite it. This
// moves that text out of the control, into runs of its own either side (with the control's formatting), so it survives. Returns how
// many fields it touched.
export function moveEdgeText(root: ParentNode): number {
  let moved = 0;
  for (const sdt of findDescendants(root, "w:sdt")) {
    const tag = sdtPropertyVal(sdt, "tag");
    const parent = sdt.parent;
    if (!tag || tag.startsWith("oakdoc.") || tag.startsWith("repeat.") || !parent || !(parent instanceof Element) || parent.name !== "w:p") continue;
    const content = childNamed(sdt, "w:sdtContent");
    if (!content) continue;
    const text = elementText(content);
    const token = "{{" + tag + "}}";
    const at = text.indexOf(token);
    if (at < 0 || text === token) continue;
    const properties = childNamed(childNamed(content, "w:r"), "w:rPr");
    const run = (value: string): Element => {
      const span = new Element("w:t", {});
      setTextValue(span, value);
      const wrapper = new Element("w:r", {}, properties ? [properties, span] : [span]);
      if (properties) properties.parent = wrapper;
      span.parent = wrapper;
      wrapper.parent = parent;
      return wrapper;
    };
    const before = text.slice(0, at);
    const after = text.slice(at + token.length);
    const index = parent.children.indexOf(sdt);
    if (after) parent.children.splice(index + 1, 0, run(after));
    if (before) parent.children.splice(index, 0, run(before));
    findDescendants(content, "w:t").forEach((node, position) => setTextValue(node, position === 0 ? token : ""));
    moved += 1;
  }
  return moved;
}
