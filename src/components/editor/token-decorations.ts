import type { EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { fieldPlaceholder } from "@/lib/templates/field-look/field-placeholder";
import { leadingZeroWords } from "@/lib/templates/field-look/leading-zero-words";
import { EACH_CLOSE_LINE, EACH_OPEN_LINE, FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { PERSON_FIELDS } from "@/lib/templates/repeats/person-fields";
import { REPEAT_LABELS } from "@/lib/templates/repeats/repeat-labels";
import { OAK_SECTION, OAK_SIGNATURE, type SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { linkLabel } from "./link-label";
import { nodeFieldLook } from "./node-field-look";
import type { SignatureNames } from "./signature-node";

const TOKEN = /\{\{[^{}]*\}\}/g;
// Drawn around the label, whose place in the line it keeps, with the code inside it in no size.
const CODE = { nodeName: "span", class: "tpl-token-code" };

type Each = { alias: string; words: string } | null;

// What stands over the {{codes}} of a template: a field under its plain name, on the green ground and in the letters it prints in, and what the card beside it says of it (fields/FieldCard.tsx); one that prints
// once for each person has a dotted line under it. A repeat is no field and keeps its code, on grey; a link to a section of the library says which (link-label.ts). A selected field has an edge. focused: the cursor is in the text, so
// the field it touches shows its code to be changed or deleted letter by letter.
export function tokenDecorations({ doc, selection }: Pick<EditorState, "doc" | "selection">, focused: boolean, names?: ReadonlyMap<string, string>): DecorationSet {
  const found: Decoration[] = [];
  // Whom the text is repeated for at this place: by its section, or between {{#each}} and {{/each}}.
  let section: Each = null;
  let block: Each = null;
  doc.descendants((node, pos, parent) => {
    if (parent === doc) {
      const isSection = node.type.name === OAK_SECTION;
      const repeat = isSection ? (node.attrs as SectionAttrs).repeat : null;
      section = repeat && { alias: PERSON_FIELDS[repeat][0]!.key.split(".")[0]!, words: REPEAT_LABELS[repeat] };
      if (isSection) block = null;
    }
    if (node.isTextblock) {
      const line = node.textContent.trim();
      const open = EACH_OPEN_LINE.exec(line);
      if (open) block = { alias: open[2]!, words: "each " + open[2] };
      else if (EACH_CLOSE_LINE.test(line)) block = null;
    }
    const says = node.type.name === OAK_SIGNATURE && names ? [...String(node.attrs.role).matchAll(FIELD_TOKEN)].flatMap(([, key]) => (names.has(key!) ? [key + "\t" + names.get(key!)!.replace(/\s+/g, " ")] : [])) : [];
    if (says.length > 0) found.push(Decoration.node(pos, pos + node.nodeSize, {}, { signNames: says.join("\n") } satisfies SignatureNames));
    if (!node.isText || !node.text) return;
    for (const match of node.text.matchAll(TOKEN)) {
      const from = pos + match.index;
      const to = from + match[0].length;
      const [field] = match[0].matchAll(FIELD_TOKEN);
      const touched = focused && selection.empty && selection.from >= from && selection.from <= to;
      const selected = touched || (!selection.empty && selection.from < to && selection.to > from);
      if (!field) {
        const link = touched || !parent ? null : linkLabel(match[0], doc.resolve(from), parent);
        if (!link) found.push(Decoration.inline(from, to, { class: "tpl-token" }));
        else found.push(Decoration.inline(from, to, CODE), Decoration.inline(from, to, { nodeName: "span", class: "tpl-token tpl-token-named" + (link.stray ? " tpl-token-stray" : "") + (selected ? " oak-field-on" : ""), "data-label": link.label, title: link.title }));
        continue;
      }
      const alias = field[1]!.split(".")[0]!;
      // "item." is asked about each person of the section.
      const each = alias === "item" ? section : [block, section].find((one) => one?.alias === alias);
      const look = "oak-field oak-field-filled" + (each ? " tpl-token-each" : "") + (selected ? " oak-field-on" : "");
      const prints = nodeFieldLook(node.marks);
      const zero = leadingZeroWords(prints);
      const about = { "data-key": field[1]!, ...(each ? { "data-each": each.words } : {}), ...(zero ? { "data-zero": zero.replace(/^, /, "") } : {}) };
      if (touched) found.push(Decoration.inline(from, to, { class: look, ...about }));
      else
        found.push(
          Decoration.inline(from, to, CODE),
          Decoration.inline(from, to, { nodeName: "span", class: look + " tpl-token-named", "data-label": fieldPlaceholder(field[1]!, prints, names?.get(field[1]!)), ...about }),
        );
    }
  });
  return DecorationSet.create(doc, found);
}
