import type { TiptapNode } from "@/lib/templates/tiptap-types";

// What the first converters wrote, in a template or in a draft made from one: the date whole in each of its parts, and resolutions in Oakportal's own letters with a number without its full stop.
export function asOldConversion(node: TiptapNode, resolution = false): TiptapNode {
  const isIt = resolution || node.attrs?.repeat === "resolutions" || /^res\d*-/.test(String(node.attrs?.id ?? ""));
  const { marks = [], ...rest } = node;
  const kept = marks.filter((mark) => mark.type !== "textStyle" && !(mark.type === "fieldLook" && mark.attrs?.date));
  const { numberStop: _stop, ...attrs } = (node.attrs ?? {}) as Record<string, unknown>;
  const letters = { type: "textStyle", attrs: { fontFamily: "georgia", fontSize: node.type === "heading" ? "12pt" : "11pt" } };
  const content = node.content?.map((child) => {
    const old = asOldConversion(child, isIt);
    return isIt && (child.type === "text" || child.type === "oakField") ? { ...old, marks: [...(old.marks ?? []), letters] } : old;
  });
  return { ...rest, ...(node.attrs ? { attrs } : {}), ...(kept.length > 0 ? { marks: kept } : {}), ...(content ? { content } : {}) };
}
