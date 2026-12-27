import type { Node as ProseNode, ResolvedPos } from "@tiptap/pm/model";
import { linkNotice } from "@/lib/templates/gone/link-notice";
import { LINK_CODE, PARTIAL_LINE } from "@/lib/templates/placeholder-token";
import { OAK_SECTION } from "@/lib/templates/sections/oak-section-name";

// What the editor shows for a {{> name}} in place of its code: on a line of its own the section whose words print there, elsewhere the notice that would print. Null for any other code.
export function linkLabel(code: string, $at: ResolvedPos, line: ProseNode): { label: string; title: string; stray: boolean } | null {
  const [link] = code.matchAll(LINK_CODE);
  if (!link) return null;
  const isTop = $at.depth === 1 || ($at.depth === 2 && $at.node(1).type.name === OAK_SECTION);
  const name = link[1]!.trim();
  if (isTop && line.type.name === "paragraph" && PARTIAL_LINE.test(line.textContent.trim())) return { label: "Words of the section “" + name + "”", title: "The words of this section of the library print here.", stray: false };
  return { label: linkNotice(name), title: "The words of a section can't print here. Put it on a line of its own, outside lists and tables.", stray: true };
}
