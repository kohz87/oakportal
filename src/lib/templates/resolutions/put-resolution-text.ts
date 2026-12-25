import { FIELD_LOOK } from "@/lib/templates/field-look/field-look-types";
import { fieldLookOf } from "@/lib/templates/field-look/field-look-of";
import { printFieldLook } from "@/lib/templates/field-look/print-field-look";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// Text of a template with one of its fields written out, in the letters that field asks for. A text that is empty then is left out.
export function putResolutionText(node: TiptapNode, key: string, value: string): TiptapNode {
  const token = new RegExp("\\{\\{\\s*" + key.replaceAll(".", "\\.") + "\\s*\\}\\}", "g");
  const write = (one: TiptapNode): TiptapNode[] => {
    if (one.type !== "text" || !token.test(one.text ?? "")) return [putResolutionText(one, key, value)];
    token.lastIndex = 0;
    const text = one.text!.replace(token, () => printFieldLook(value, fieldLookOf(one.marks)));
    // Other fields of the same piece of text keep how they print.
    const marks = text.includes("{{") ? one.marks : one.marks?.filter((mark) => mark.type !== FIELD_LOOK);
    const { marks: _was, ...rest } = one;
    void _was;
    return text === "" ? [] : [{ ...rest, text, ...(marks?.length ? { marks } : {}) }];
  };
  return node.content ? { ...node, content: node.content.flatMap(write) } : node;
}
