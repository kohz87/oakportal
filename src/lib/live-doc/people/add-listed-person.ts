import { changeLiveText } from "@/lib/live-doc/change-live-text";
import { listSignatureNodes } from "@/lib/live-doc/list-signature-nodes";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import type { PersonRef } from "@/lib/live-doc/make-live-people";
import { OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { isPersonLine } from "./is-person-line";
import { lineWords } from "./line-words";
import { listOwnedNodes } from "./list-owned-nodes";

// Adds a person to a list an {{#each}} wrote out: the text keeps no pattern of it, so everywhere it stands they get the lines and signature
// blocks of the last person there, written for them. Only lines still as they were made (made, see madeLineWords) are copied, never words
// somebody typed about another. Null when no such line is left to go by. newId names the new signature blocks.
export function addListedPerson(live: LiveDocument, list: string, person: Omit<LivePerson, "key">, made: ReadonlySet<string>, newId: () => string): LiveDocument | null {
  const here = live.state.people[list] ?? [];
  const known = [...here, ...(live.state.removedPeople[list] ?? [])];
  const key = "p" + (Math.max(0, ...known.map((one) => Number(/^p(\d+)$/.exec(one.key)?.[1] ?? 0))) + 1);
  let model: LivePerson | null = null;
  const ownerOf = (node: TiptapNode): string | null => {
    const owners = listOwnedNodes(node);
    const [first] = owners;
    return first && first.list === list && owners.every((one) => one.list === list && one.key === first.key) && (node.type === OAK_SIGNATURE || made.has(lineWords(node))) ? first.key : null;
  };
  const forNew = (node: TiptapNode): TiptapNode => {
    const owned = (node.attrs?.person as PersonRef | null | undefined) ? { ...node, attrs: { ...node.attrs, person: { list, key }, ...(node.type === OAK_SIGNATURE ? { id: newId() } : {}) } } : node;
    return owned.content ? { ...owned, content: owned.content.map(forNew) } : owned;
  };
  // A line of nobody's among theirs comes along as it was made; a signature block of nobody's was put there by hand.
  const comesAlong = (node: TiptapNode) => listOwnedNodes(node).length === 0 && listSignatureNodes(node).length === 0 && made.has(lineWords(node));
  const write = (node: TiptapNode): TiptapNode => {
    const children = node.content ?? [];
    if (children.length === 0) return node;
    const own = children.map(ownerOf);
    // A whole list or table is one person's only when somebody else has the like of it beside it; otherwise it holds everybody's lines.
    const isLine = (child: TiptapNode) => isPersonLine(child) || child.type === "listItem" || child.type === OAK_SIGNATURE;
    const owners = children.map((child, i) => (isLine(child) || children.some((other, n) => own[n] && own[n] !== own[i] && other.type === child.type && lineWords(other) === lineWords(child)) ? own[i]! : null));
    const place = (owner: string) => here.findIndex((one) => one.key === owner);
    // With one person only, a line of nobody's between two of theirs may as well part two lists.
    const alone = new Set(owners.filter((owner) => owner !== null)).size === 1;
    const content = children.flatMap((child, i) => {
      const owner = owners[i];
      if (!owner) return [write(child)];
      // People stand in the order of their list, so where the order does not go on, one writing-out of it ends. The new person goes there.
      const next = (alone ? owners.slice(i + 1, i + 2) : owners.slice(i + 1)).find((one) => one !== null);
      if (next && place(next) >= place(owner)) return [child];
      let from = i;
      while (from > 0 && (owners[from - 1] === owner || (!alone && owners[from - 1] === null && owners.slice(0, from).findLast((one) => one !== null) === owner))) from -= 1;
      model = here.find((one) => one.key === owner) ?? model;
      return [child, ...children.slice(from, i + 1).filter((one, n) => owners[from + n] === owner || comesAlong(one)).map(forNew)];
    });
    return { ...node, content };
  };
  const { doc, state } = changeLiveText(live, write);
  if (!model) return null;
  // A detail the lines print and the record does not hold is a blank somebody can fill.
  const blank = Object.fromEntries(Object.keys((model as LivePerson).fields).map((name) => [name, { value: "", source: "company" as const }]));
  return { doc, state: { ...state, people: { ...state.people, [list]: [...here, { ...person, key, fields: { ...blank, ...person.fields } }] } } };
}
