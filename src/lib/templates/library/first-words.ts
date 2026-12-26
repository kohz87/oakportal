import { collectTextBlocks } from "@/lib/templates/collect-text-blocks";
import { fieldPlaceholder } from "@/lib/templates/field-look/field-placeholder";
import { FIELD_TOKEN, PARTIAL_LINE } from "@/lib/templates/placeholder-token";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// How a wording begins, in a line: whole words, a field by its name. A first line that only says the section's name again is left out. label: that name.
export function firstWords(wording: TiptapNode, label: string, most = 140): string {
  const lines = collectTextBlocks(wording).map((line) => line.replace(/\uFFFC/g, "").replace(/\s+/g, " ").trim()).filter((line) => line !== "" && !PARTIAL_LINE.test(line));
  const rest = lines[0]?.toLowerCase() === label.trim().toLowerCase() ? lines.slice(1) : lines;
  const text = rest.join(" ").replace(FIELD_TOKEN, (_token, key: string) => fieldPlaceholder(key, null));
  if (text.length <= most) return text;
  const end = text.lastIndexOf(" ", most);
  return text.slice(0, end > 0 ? end : most).replace(/[\uD800-\uDBFF]$/, "") + "…";
}
