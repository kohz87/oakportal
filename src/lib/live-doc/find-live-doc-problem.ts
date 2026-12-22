import { listSections } from "@/lib/templates/sections/list-sections";
import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { listFieldNodes } from "./list-field-nodes";
import type { LiveDocument } from "./live-document";
import { LIVE_MARK_TYPES, LIVE_NODE_TYPES } from "./live-node-types";
import { liveSectionNodes } from "./live-section-nodes";
import { readLiveField } from "./read-live-field";

const RELOAD = " Reload the page and try again.";

// Why a text and its values do not belong together, or null: the text holds exactly the sections that are on, in the document's order, with
// nothing beside them; a section is required in its settings and in the state or in neither; and every node, mark and field, parked ones
// too, is one the document knows. The shape of both was checked before this.
export function findLiveDocProblem(live: LiveDocument): string | null {
  const { doc, state } = live;
  const inText = listSections(doc).map((node) => node.attrs.id);
  const on = state.sectionOrder.filter((id) => state.sections[id]?.on);
  const count = doc.content?.length ?? 0;
  if (inText.join() !== on.join() || count === 0 || (state.sectionOrder.length > 0 && count !== inText.length)) return "The sections of the text are not the ones that are on." + RELOAD;
  const nodes = liveSectionNodes(live);
  if (nodes.some(({ attrs }) => (attrs.use === "required") !== (state.sections[attrs.id]!.by === "required"))) return "A required section cannot be changed." + RELOAD;
  const everything = [doc, ...nodes.filter(({ attrs }) => !state.sections[attrs.id]!.on)];
  const stack: TiptapNode[] = [...everything];
  for (let node = stack.pop(); node; node = stack.pop()) {
    if (!LIVE_NODE_TYPES.has(node.type) || node.marks?.some((mark) => !LIVE_MARK_TYPES.has(mark.type))) return "The document holds something the editor does not know." + RELOAD;
    stack.push(...(node.content ?? []));
  }
  if (everything.flatMap(listFieldNodes).some((node) => !readLiveField(state, node.attrs as FieldAttrs))) return "The text holds a field this document does not have." + RELOAD;
  return null;
}
