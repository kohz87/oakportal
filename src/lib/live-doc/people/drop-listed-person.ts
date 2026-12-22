import { changeLiveText } from "@/lib/live-doc/change-live-text";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { PersonRef } from "@/lib/live-doc/make-live-people";
import { OAK_FIELD, OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { isPersonLine } from "./is-person-line";
import { lineWords } from "./line-words";
import { listOwnedNodes } from "./list-owned-nodes";

// These may not stand empty.
const HOLDERS = new Set(["doc", "oakSection", "tableCell", "tableHeader", "listItem"]);

// Takes a person out of a list an {{#each}} wrote out, for good (an earlier version still has them), also in sections that are set aside: their
// signature blocks, and every line that names them and nobody else of a list. A list item goes when its own first line names them. A line that
// names somebody else too, or that somebody wrote on, stays without their values. made holds the words of the lines as they were made
// (madeLineWords). Other text stays.
export function dropListedPerson(live: LiveDocument, list: string, key: string, made: ReadonlySet<string>): LiveDocument {
  const isTheirs = (person: PersonRef) => person.list === list && person.key === key;
  const clean = (node: TiptapNode): TiptapNode | null => {
    const owners = listOwnedNodes(node);
    if (!owners.some(isTheirs)) return node;
    const line = isPersonLine(node) || (node.type === "listItem" && listOwnedNodes(node.content?.[0] ?? node).some(isTheirs));
    if (node.type === OAK_FIELD || node.type === OAK_SIGNATURE || (line && owners.every(isTheirs) && made.has(lineWords(node)))) return null;
    const content = (node.content ?? []).flatMap((child) => clean(child) ?? []);
    if (content.length > 0 && !(node.type === "listItem" && content[0]!.type !== "paragraph")) return { ...node, content };
    if (HOLDERS.has(node.type)) return { ...node, content: [{ type: "paragraph" }, ...content] };
    return isPersonLine(node) ? { ...node, content } : null;
  };
  const { doc, state } = changeLiveText(live, (holder) => clean(holder)!);
  return { doc, state: { ...state, people: { ...state.people, [list]: (state.people[list] ?? []).filter((one) => one.key !== key) } } };
}
