import type { EditorState, Transaction } from "@tiptap/pm/state";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { readDefinitions } from "@/lib/templates/own-fields/read-definitions";
import { fieldTokens } from "./field-tokens";

// Takes a field out of a text: what it is, each place of it in the words, and the rules that read it, whose sections then start as they are set. One step for Undo.
export function removeField(state: EditorState, key: string): Transaction {
  const left = readDefinitions(state.doc).filter((field) => field.key !== key);
  const tr = state.tr.setDocAttribute("fields", left.length > 0 ? left : null);
  state.doc.descendants((node, pos) => {
    if ((node.attrs.rule as { field?: unknown } | null | undefined)?.field === key) tr.setNodeAttribute(pos, "rule", null);
    if (typeof node.attrs.role === "string") {
      const role = node.attrs.role.replace(FIELD_TOKEN, (token: string, name: string) => (name === key ? "" : token));
      if (role !== node.attrs.role) tr.setNodeAttribute(pos, "role", role.trim());
    }
  });
  for (const { from, to } of fieldTokens(state.doc, key).reverse()) tr.delete(from, to);
  return tr;
}
