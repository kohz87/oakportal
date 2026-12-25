import { listSections } from "@/lib/templates/sections/list-sections";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { carryTypedResolutions } from "./carry-typed-resolutions";
import type { LiveDocument } from "./live-document";
import { resolutionParts, type ResolutionPart } from "./resolution-parts";
import { sameJson } from "./same-json";

// The document somebody wrote in (mine), with the resolutions the answers give it now (fresh): one that is in both keeps the words it has in mine, wherever it stands now, one that is new
// comes as it is made, and one that was taken out is gone. What was written in the template's place for them goes into the resolution made of it (carry-typed-resolutions.ts). As it is when their resolutions are the same, when another part differs too (then the template changed),
// or when something written there has no resolution to go to.
export function followResolutions(mine: LiveDocument, fresh: LiveDocument): LiveDocument {
  const [had, wanted] = [resolutionParts(mine), resolutionParts(fresh)];
  const others = (parts: ResolutionPart[]) => parts.flatMap((one) => (one.resolution ? [] : [one.id]));
  const listed = (parts: ResolutionPart[]) => parts.flatMap((one) => (one.resolution ? [[one.id, one.settings]] : []));
  if (sameJson(listed(had), listed(wanted)) || !sameJson(others(had), others(wanted))) return mine;
  const carried = carryTypedResolutions(mine, fresh);
  if (!carried) return mine;
  const texts = new Map<string, SectionNode>();
  for (const node of listSections(fresh.doc)) texts.set("fresh " + node.attrs.id, node);
  for (const node of listSections(mine.doc)) texts.set("mine " + node.attrs.id, node);
  const sections: LiveDocument["state"]["sections"] = {};
  const order: string[] = [];
  const content: TiptapNode[] = [];
  for (const part of wanted) {
    const known = had.find((one) => one.id === part.id && (!part.resolution || sameJson(one.settings, part.settings)));
    const from = known ? mine : fresh;
    // Its copies are of the people it was written for: whoever came or went since is settled after this (refill-live.ts).
    for (const id of (known ?? part).sections) {
      const words = known ? undefined : carried.get(id);
      const put = (node: SectionNode): SectionNode => (words ? { ...node, content: words } : node);
      const section = from.state.sections[id]!;
      sections[id] = section.parked ? { ...section, parked: put(section.parked) } : section;
      order.push(id);
      const node = texts.get((known ? "mine " : "fresh ") + id);
      const text = node && put(node);
      if (text) content.push(text);
    }
  }
  // A clause may be the first text here with a font of its own.
  const attrs = fresh.doc.attrs || mine.doc.attrs ? { ...fresh.doc.attrs, ...mine.doc.attrs } : undefined;
  const kept = <T,>(lists: Readonly<Record<string, T>>) => Object.fromEntries(Object.entries(lists).filter(([list]) => Object.hasOwn(fresh.state.people, list)));
  return {
    doc: { ...mine.doc, ...(attrs ? { attrs } : {}), content },
    state: {
      ...mine.state,
      sections,
      sectionOrder: order,
      fieldOrder: fresh.state.fieldOrder,
      fields: Object.fromEntries(fresh.state.fieldOrder.map((key) => [key, Object.hasOwn(mine.state.fields, key) ? mine.state.fields[key]! : fresh.state.fields[key]!])),
      people: { ...fresh.state.people, ...kept(mine.state.people) },
      removedPeople: kept(mine.state.removedPeople),
    },
  };
}
