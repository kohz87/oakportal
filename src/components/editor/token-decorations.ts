import type { EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";

const TOKEN = /\{\{[^{}]*\}\}/g;

// The chips over the {{codes}} of a template: a field under its plain name, with the code in its tooltip. focused: the cursor is in the text, so the field it touches shows its code to be changed or deleted letter by letter.
export function tokenDecorations({ doc, selection }: Pick<EditorState, "doc" | "selection">, focused: boolean): DecorationSet {
  const found: Decoration[] = [];
  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    for (const match of node.text.matchAll(TOKEN)) {
      const from = pos + match.index;
      const to = from + match[0].length;
      const [field] = match[0].matchAll(FIELD_TOKEN);
      const touched = focused && selection.empty && selection.from >= from && selection.from <= to;
      const named = field && !touched ? { class: "tpl-token tpl-token-named", "data-label": ruleFieldLabel(field[1]!), title: match[0] } : { class: "tpl-token" };
      found.push(Decoration.inline(from, to, named));
    }
  });
  return DecorationSet.create(doc, found);
}
