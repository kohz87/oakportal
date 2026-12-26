import { fieldLookOf } from "@/lib/templates/field-look/field-look-of";
import { printFieldLook } from "@/lib/templates/field-look/print-field-look";
import { formatTokenValue } from "@/lib/templates/format-token-value";
import { lookupPath } from "@/lib/templates/lookup-path";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The text of a scope of work with the details of its service that print in a way of their own (the day, the month or the year of a date, capitals) written in, which its HTML cannot say. Every other {{key}} stays, and so
// does one without a value; the same object when there is none.
export function printScopeLooks(node: TiptapNode, data: Record<string, unknown>): TiptapNode {
  if (node.type === "text") {
    const look = fieldLookOf(node.marks);
    if (!look) return node;
    const text = (node.text ?? "").replace(FIELD_TOKEN, (token, key: string) => {
      const value = formatTokenValue(lookupPath({ data, aliases: {} }, key));
      return value === null || /[\n{}]/.test(value) ? token : printFieldLook(value, look);
    });
    return text === node.text ? node : { ...node, text };
  }
  const content = node.content?.map((child) => printScopeLooks(child, data));
  return content?.some((child, at) => child !== node.content![at]) ? { ...node, content } : node;
}
