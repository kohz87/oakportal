import { isTag, type Element } from "domhandler";
import type { ParagraphLook } from "@/lib/templates/block-look/block-look-types";
import { FIELD_LOOK } from "@/lib/templates/field-look/field-look-types";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { elementText } from "@/lib/templates/oak-doc/element-text";
import type { ServiceModel } from "@/lib/templates/sections/agreement-attrs-schema";
import type { TiptapMark, TiptapNode } from "@/lib/templates/tiptap-types";

const MARKS = { "w:b": "bold", "w:i": "italic", "w:u": "underline", "w:strike": "strike" } as const;

// One Word paragraph of a scope of work as a line set like the model line, with the marks, place and alignment the wording itself asks for. off: marks it cannot have.
export function serviceLine(paragraph: Element, model: TiptapNode, off: ServiceModel["off"] = []): TiptapNode {
  const properties = childNamed(paragraph, "w:pPr");
  const indent = childNamed(properties, "w:ind")?.attribs;
  const align = childNamed(properties, "w:jc")?.attribs["w:val"];
  const own = { ...(model.attrs?.look as ParagraphLook | undefined) };
  if (indent) {
    // It says all of its place, as in the Word file.
    delete own.right;
    delete own.first;
    own.left = Number(indent["w:left"]) / 20;
    if (indent["w:hanging"]) own.first = -Number(indent["w:hanging"]) / 20;
  }
  if (childNamed(properties, "w:keepNext")) own.pages = ["next", ...(own.pages ?? []).filter((one) => one !== "next")];
  const all = model.content?.[0]?.marks ?? [];
  const letters = all.filter(({ type }) => type !== FIELD_LOOK);
  const inCapitals = letters.length < all.length;
  const content = paragraph.children.filter(isTag).filter((one) => one.name === "w:r").flatMap((run): TiptapNode[] => {
    if (childNamed(run, "w:br")) return [{ type: "hardBreak" }];
    const text = elementText(run);
    const asked = Object.entries(MARKS).filter(([name]) => childNamed(childNamed(run, "w:rPr"), name)).map(([, type]): TiptapMark => ({ type }));
    const marks = [...letters, ...asked.filter(({ type }) => !(off as string[]).includes(type) && !letters.some((one) => one.type === type))];
    return text === "" ? [] : [{ type: "text", text: inCapitals ? text.toUpperCase() : text, ...(marks.length > 0 ? { marks } : {}) }];
  });
  const attrs = { ...model.attrs, ...(Object.keys(own).length > 0 ? { look: own } : {}), ...(align ? { textAlign: align === "both" ? "justify" : align } : {}) };
  return { type: "paragraph", ...(Object.keys(attrs).length > 0 ? { attrs } : {}), content };
}
