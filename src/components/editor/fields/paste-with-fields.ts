import { Fragment, Slice } from "@tiptap/pm/model";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { askedSpecs } from "@/lib/templates/own-fields/asked-specs";
import { definitionClashes, type DefinitionClash } from "@/lib/templates/own-fields/definition-clashes";
import type { FieldDefinition } from "@/lib/templates/own-fields/field-definition-schema";
import { linkedDefinitions } from "@/lib/templates/own-fields/linked-definitions";
import { linkedNames } from "@/lib/templates/own-fields/linked-names";
import { ownSectionWithFields } from "@/lib/templates/own-fields/own-section-with-fields";
import { specDefinition } from "@/lib/templates/own-fields/spec-definition";
import { textFieldKeys } from "@/lib/templates/own-fields/text-field-keys";
import type { PartialMap } from "@/lib/templates/render-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { addFields } from "./add-fields";

// put: "both" gives a field that clashes a name of its own, "one" asks as the text here does.
export type FieldPaste = { clashes: DefinitionClash[]; put: (state: EditorState, way: "one" | "both") => Transaction };

// Copied words that go in where the cursor is, with what the fields made in their text are (came), in one step for Undo; null when none of these is named in them and nothing in them follows the library: they go in like any
// others. What clashes with the text here is told first. A link to the library brings its own fields, so they are looked at too, also when the words name none themselves.
export function pasteWithFields(state: EditorState, slice: Slice, came: readonly FieldDefinition[], { words, specs }: { words: PartialMap; specs: readonly FieldSpec[] }): FieldPaste | null {
  const nodes = (slice.content.toJSON() ?? []) as TiptapNode[];
  const piece: TiptapNode = { type: "doc", content: nodes };
  const named = new Set(textFieldKeys(piece));
  const made = came.filter(({ key }) => named.has(key));
  if (made.length === 0 && linkedNames(piece, words).length === 0) return null;
  const here = askedSpecs(state.doc.toJSON() as TiptapNode, words, specs);
  const coming = new Map([...made, ...linkedDefinitions(piece, words).map(({ field }) => field)].reverse().map((field) => [field.key, field]));
  const clashes = definitionClashes(here, coming.values());
  return {
    clashes,
    put: (now, way) => {
      const own = way === "both" ? ownSectionWithFields(nodes, { clashes, words, others: here, made }) : { nodes, fields: [] };
      const content = own.fields.length > 0 ? Fragment.fromJSON(now.schema, own.nodes) : slice.content;
      const most = Slice.maxOpen(content);
      const put = new Slice(content, Math.min(slice.openStart, most.openStart), Math.min(slice.openEnd, most.openEnd));
      const [only] = put.openStart === 0 && put.openEnd === 0 && content.childCount === 1 ? [content.firstChild] : [];
      const tr = only ? now.tr.replaceSelectionWith(only, false) : now.tr.replaceSelection(put);
      const fields = own.fields.length > 0 ? own.fields : [...(way === "one" ? clashes.map((one) => specDefinition(one.key, one.here)) : []), ...made];
      return addFields(tr, fields)!.scrollIntoView().setMeta("paste", true).setMeta("uiEvent", "paste");
    },
  };
}
