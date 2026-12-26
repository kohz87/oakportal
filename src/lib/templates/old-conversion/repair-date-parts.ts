import { OAK_FIELD } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { dateLineFields } from "./date-line-fields";
import { datePartPatterns } from "./date-part-patterns";
import { withDatePattern } from "./with-date-pattern";

// A line whose date stands in parts that each printed the whole date, with every part printing its own again; the same line when there is none.
export function repairDateParts(content: TiptapNode[]): TiptapNode[] {
  const { text, fields } = dateLineFields(content);
  const parts = datePartPatterns(text, fields);
  if (parts.size === 0) return content;
  let start = 0;
  return content.flatMap((node): TiptapNode[] => {
    const from = start;
    start += node.type === "text" ? (node.text ?? "").length : 1;
    const mine = fields.flatMap((field, at) => (parts.has(at) && field.from >= from && field.to <= start ? [{ ...field, pattern: parts.get(at)! }] : []));
    if (mine.length === 0) return [node];
    if (node.type === OAK_FIELD) return [withDatePattern(node, mine[0]!.pattern)];
    const out: TiptapNode[] = [];
    let at = from;
    for (const field of mine) {
      if (field.from > at) out.push({ ...node, text: text.slice(at, field.from) });
      out.push(withDatePattern({ ...node, text: text.slice(field.from, field.to) }, field.pattern));
      at = field.to;
    }
    return at < start ? [...out, { ...node, text: text.slice(at, start) }] : out;
  });
}
