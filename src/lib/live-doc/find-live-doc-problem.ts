import { agreementLayoutNodes } from "@/lib/templates/agreement/agreement-layout-nodes";
import { listSections } from "@/lib/templates/sections/list-sections";
import { OAK_AGREEMENT, type FieldAttrs, type SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { isFontKey } from "@/lib/templates/letter/is-font-key";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { listFieldNodes } from "./list-field-nodes";
import type { LiveDocument } from "./live-document";
import { LIVE_MARK_TYPES, LIVE_NODE_TYPES } from "./live-node-types";
import { liveSectionNodes } from "./live-section-nodes";
import { listSignatureNodes } from "./list-signature-nodes";
import { copyOwner } from "./people/copy-owner";
import { entryField } from "./people/entry-field";
import { readLiveField } from "./read-live-field";
import { textSectionIds } from "./text-section-ids";

const RELOAD = " Reload the page and try again.";

// Why a text and its values do not belong together, or null: the text holds exactly the sections that are on, in the document's order, with
// nothing beside them; each person's copy is on or off with its repeated section; a section is required in its settings and in the state or in
// neither; every signature block has an id of its own in its section; and every node, mark and field, those set aside too, is one the document knows; and what an agreement fills has its agreement. The shape of both was checked before this.
export function findLiveDocProblem(live: LiveDocument): string | null {
  const { doc, state } = live;
  const inText = listSections(doc).map((node) => node.attrs.id);
  const count = doc.content?.length ?? 0;
  if (inText.join() !== textSectionIds(state).join() || count === 0 || (state.sectionOrder.length > 0 && count !== inText.length)) return "The sections of the text are not the ones that are on." + RELOAD;
  const nodes = liveSectionNodes(live);
  if (nodes.some(({ attrs }) => (attrs.use === "required") !== (state.sections[attrs.id]!.by === "required"))) return "A section that is always on cannot be changed." + RELOAD;
  const apart = state.sectionOrder.some((id) => {
    const whole = state.sections[copyOwner(state, id)?.pattern.attrs.id ?? id]!;
    return whole.on !== state.sections[id]!.on || whole.by !== state.sections[id]!.by;
  });
  if (apart) return "A repeated section is on or off for everybody." + RELOAD;
  const patterns = nodes.filter(({ attrs }) => state.sections[attrs.id]!.pattern !== null);
  const removed = Object.values(state.removedPeople).flat().flatMap((person) => Object.values(person.parked));
  const texts = [doc, ...nodes.filter(({ attrs }) => !state.sections[attrs.id]!.on && !patterns.some((one) => one.attrs.id === attrs.id)), ...removed];
  // A size of another kind may have been pasted before there was a list. It never printed, so it is no reason to refuse the document.
  const stack: TiptapNode[] = [...texts, ...patterns];
  for (let node = stack.pop(); node; node = stack.pop()) {
    if (!LIVE_NODE_TYPES.has(node.type) || node.marks?.some((mark) => !LIVE_MARK_TYPES.has(mark.type) || !isFontKey(mark.attrs?.fontFamily ?? "arial"))) return "The document holds something the editor does not know." + RELOAD;
    if (node.type === OAK_AGREEMENT && !state.agreement) return "This document prints an agreement's services, fees or companies, but was not made for an agreement." + RELOAD;
    stack.push(...(node.content ?? []), ...agreementLayoutNodes(node));
  }
  const unknown = (node: TiptapNode) => !readLiveField(state, node.attrs as FieldAttrs);
  const strange =
    texts.flatMap(listFieldNodes).some(unknown) ||
    // In a pattern, a field about the entry of the list belongs to nobody yet.
    patterns.some((pattern) => listFieldNodes(pattern).some((node) => !entryField((node.attrs as FieldAttrs).key, pattern.attrs.repeat!, { list: "", key: "" }) && unknown(node)));
  if (strange) return "The text holds a field this document does not have." + RELOAD;
  // A box for signing follows the id of its block, so two blocks of one section may not share one.
  const holders = state.sectionOrder.length === 0 ? [doc] : [...listSections(doc), ...texts.slice(1), ...patterns];
  const blocks = holders.map((holder) => listSignatureNodes(holder).map((node) => node.attrs as SignatureAttrs));
  if (blocks.some((own) => new Set(own.map((one) => one.id)).size !== own.length)) return "Two signature blocks have the same id." + RELOAD;
  const nobody = blocks.flat().some(({ person }) => person && !(Object.hasOwn(state.people, person.list) && state.people[person.list]!.some((one) => one.key === person.key)));
  return nobody ? "A signature block is for somebody this document does not have." + RELOAD : null;
}
