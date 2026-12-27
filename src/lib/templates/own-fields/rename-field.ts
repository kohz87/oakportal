import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The text with another field in the place of this one, in its words, in what a signature says and in the rules of its sections. For words that go in where the name is taken (definition-clashes.ts); a field that is
// only called something else keeps its key.
export function renameField<T extends TiptapNode>(node: T, from: string, to: string): T {
  const words = (text: string) => text.replace(FIELD_TOKEN, (token, key: string) => (key === from ? "{{" + to + "}}" : token));
  const { attrs } = node;
  const rule = attrs?.rule as { field?: unknown } | null | undefined;
  return {
    ...node,
    ...(node.text === undefined ? {} : { text: words(node.text) }),
    ...(attrs ? { attrs: { ...attrs, ...(typeof attrs.role === "string" ? { role: words(attrs.role) } : {}), ...(rule?.field === from ? { rule: { ...rule, field: to } } : {}) } } : {}),
    ...(node.content ? { content: node.content.map((child) => renameField(child, from, to)) } : {}),
  };
}
