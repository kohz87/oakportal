import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import { listFieldAttrs } from "../list-field-attrs";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { LiveDocument } from "../live-document";
import { copyOwner } from "../people/copy-owner";
import { liveListName } from "../people/live-list-name";

// One section of a document as a document of its own, with the questions and people it needs: what addLiveSections puts in, so a section that was taken out can come back. Its words are as they stand.
export function liveSectionPiece({ doc, state }: LiveDocument, id: string): LiveDocument {
  const ids = state.sectionOrder.filter((one) => (copyOwner(state, one)?.pattern.attrs.id ?? one) === id);
  const inText = new Map(listSections(doc).map((node) => [node.attrs.id, node]));
  const nodes = ids.flatMap((one) => state.sections[one]!.parked ?? inText.get(one) ?? []);
  const { pattern, by } = state.sections[id]!;
  const list = pattern && liveListName(pattern.attrs);
  const all = pattern ? [...nodes, pattern] : nodes;
  const asked = new Set([...listFieldAttrs(all).filter(({ person }) => !person).map(({ key }) => key), ...all.flatMap(({ attrs }) => wholeRule(attrs)?.field ?? [])]);
  const fieldOrder = state.fieldOrder.filter((key) => asked.has(key));
  return {
    doc: { type: "doc", content: nodes },
    state: {
      v: 1,
      fieldOrder,
      fields: Object.fromEntries(fieldOrder.map((key) => [key, state.fields[key]!])),
      sectionOrder: ids,
      sections: Object.fromEntries(ids.map((one) => [one, { on: true as const, by, parked: null, pattern: state.sections[one]!.pattern }])),
      people: list ? { [list]: state.people[list] ?? [] } : {},
      removedPeople: {},
    },
  };
}
