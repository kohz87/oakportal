import { listFieldNodes } from "@/lib/live-doc/list-field-nodes";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// What is one line about a person: it goes as a whole. A list line is, when its own first line names them.
const LINES = new Set(["paragraph", "heading", "codeBlock", "tableRow"]);
// These may not stand empty.
const HOLDERS = new Set(["oakSection", "tableCell", "tableHeader", "listItem"]);

// Takes a person out of a list an {{#each}} wrote out, for good (an earlier version still has them): every line that names them and nobody else
// of a list goes, also in sections that are set aside; on a line that names somebody else too only their own values go. Other text stays.
export function dropListedPerson({ doc, state }: LiveDocument, list: string, key: string): LiveDocument {
  const isTheirs = (node: TiptapNode) => {
    const { person } = node.attrs as FieldAttrs;
    return person?.list === list && person.key === key;
  };
  const clean = (node: TiptapNode): TiptapNode | null => {
    const fields = listFieldNodes(node);
    if (!fields.some(isTheirs)) return node;
    const alone = !fields.some((field) => (field.attrs as FieldAttrs).person && !isTheirs(field));
    const line = LINES.has(node.type) || (node.type === "listItem" && listFieldNodes(node.content?.[0] ?? node).some(isTheirs));
    if (node.type === "oakField" || (line && alone)) return null;
    const content = (node.content ?? []).flatMap((child) => clean(child) ?? []);
    if (content.length > 0 && !(node.type === "listItem" && content[0]!.type !== "paragraph")) return { ...node, content };
    if (HOLDERS.has(node.type)) return { ...node, content: [{ type: "paragraph" }, ...content] };
    return LINES.has(node.type) ? { ...node, content } : null;
  };
  const section = <T extends SectionNode | null>(node: T): T => (node === null ? node : (clean(node) as T));
  const content = (doc.content ?? []).flatMap((node) => clean(node) ?? []);
  return {
    doc: { ...doc, content: content.length > 0 ? content : [{ type: "paragraph" }] },
    state: {
      ...state,
      sections: Object.fromEntries(Object.entries(state.sections).map(([id, one]) => [id, { ...one, parked: section(one.parked), pattern: section(one.pattern) }])) as LiveState["sections"],
      people: { ...state.people, [list]: (state.people[list] ?? []).filter((one) => one.key !== key) },
      removedPeople: Object.fromEntries(
        Object.entries(state.removedPeople).map(([name, people]) => [name, people.map((one) => ({ ...one, parked: Object.fromEntries(Object.entries(one.parked).map(([id, node]) => [id, section(node)])) }))]),
      ),
    },
  };
}
