import { blockText } from "@/lib/templates/block-text";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";

// Whether the first words of a section greet somebody ("Dear Sir").
export function opensWithGreeting({ content }: SectionNode): boolean {
  const first = (content ?? []).map((block) => blockText(block).trim()).find(Boolean) ?? "";
  return /^(dear|to whom|hi|hello|greetings|good (morning|afternoon|evening|day))\b/i.test(first);
}
