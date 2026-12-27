import { ownCopyOf } from "@/lib/templates/library/own-copy-of";
import type { PartialMap } from "@/lib/templates/render-types";
import { OAK_SECTION } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { DefinitionClash } from "./definition-clashes";
import { definitionSpec } from "./definition-spec";
import type { FieldDefinition } from "./field-definition-schema";
import { linkedDefinitions } from "./linked-definitions";
import { newFieldKey } from "./new-field-key";
import { renameField } from "./rename-field";
import { sameKind } from "./same-kind";

export type OwnFieldsAt = {
  clashes: readonly DefinitionClash[];
  words: PartialMap;
  /** The fields of the text the words go into. */
  others: readonly Pick<FieldDefinition, "key" | "label">[];
  /** The fields made in the words themselves, when they come from another text. */
  made?: readonly FieldDefinition[];
};

// Words that go into a text where they ask for something else under a name that is there: their fields come along, and the one that clashes gets a name and a key of its own, "Amount (Loan)" after the section it is in,
// else "Amount 2". What the library says of such a field becomes the text's own copy. The same words, without fields, when none of the clashes is theirs.
export function ownSectionWithFields<T extends TiptapNode>(nodes: readonly T[], { clashes, words, others, made = [] }: OwnFieldsAt): { nodes: T[]; fields: FieldDefinition[] } {
  const isWrong = (field: FieldDefinition) => clashes.some(({ key, here }) => key === field.key && !sameKind(here, definitionSpec(field)));
  const linked = linkedDefinitions({ type: "doc", content: [...nodes] }, words).map(({ field }) => field);
  const isCopied = linked.some(isWrong);
  const fields = [...new Map([...made, ...(isCopied ? linked : [])].reverse().map((field) => [field.key, field])).values()];
  if (!fields.some(isWrong)) return { nodes: [...nodes], fields: [] };
  let own = [...nodes];
  // A section of the library may hold another one, a few deep at the most.
  for (let depth = 0; isCopied && depth < 5 && own.some((node) => templatePartialKeys({ type: "doc", content: [node] }).some((name) => words.has(name))); depth++) {
    own = own.flatMap((node) => (node.type === OAK_SECTION ? [{ ...node, content: ownCopyOf(node.content ?? [], words) }] : (ownCopyOf([node], words) as T[])));
  }
  const keys = new Set([...others, ...fields].map(({ key }) => key));
  const names = new Set([...others, ...fields].map(({ label }) => label.trim().toLowerCase()));
  const title = nodes[0]?.type === OAK_SECTION ? String(nodes[0].attrs?.title ?? "") : "";
  return {
    fields: fields.map((field) => {
      if (!isWrong(field)) return field;
      const said = title ? field.label.slice(0, 120) + " (" + title.slice(0, 70) + ")" : field.label.slice(0, 190);
      let label = said;
      for (let count = 2; names.has(label.trim().toLowerCase()); count++) label = said + " " + count;
      const key = newFieldKey(label, keys, field.key.startsWith("item."));
      names.add(label.trim().toLowerCase());
      keys.add(key);
      own = own.map((node) => renameField(node, field.key, key));
      return { ...field, key, label };
    }),
    nodes: own,
  };
}
