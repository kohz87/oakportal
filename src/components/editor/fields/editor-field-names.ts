import type { Node as ProseNode } from "@tiptap/pm/model";
import { fieldNames } from "@/lib/templates/own-fields/field-names";
import type { PartialMap } from "@/lib/templates/render-types";

const known = new WeakMap<ProseNode, { words: PartialMap; names: ReadonlyMap<string, string> }>();

// What the fields of the text in an editor are called (field-names.ts). It is asked for with every move of the cursor by whatever draws them, so it is worked out once for each text.
export function editorFieldNames(doc: ProseNode, words: PartialMap): ReadonlyMap<string, string> {
  const last = known.get(doc);
  if (last?.words === words) return last.names;
  const names = fieldNames(doc.toJSON(), words);
  known.set(doc, { words, names });
  return names;
}
