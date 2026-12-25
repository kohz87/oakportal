import { isResolutionSection } from "@/lib/templates/resolutions/is-resolution-section";
import { SUBJECT_LINE_KEY } from "@/lib/templates/resolutions/subject-line-key";
import type { LiveDocument } from "./live-document";
import { liveSectionNodes } from "./live-section-nodes";
import { copyOwner } from "./people/copy-owner";
import { liveListName } from "./people/live-list-name";

export type ResolutionPart = { id: string; bases: string[]; sections: string[]; list: string | null; settings: unknown[]; resolution: boolean };

// The document in the parts that move as one: a section by itself, or the repeated sections that stand together for one list, whose copies are written out person by person.
export function resolutionParts({ doc, state }: LiveDocument): ResolutionPart[] {
  const attrs = new Map(liveSectionNodes({ doc, state }).map((node) => [node.attrs.id, node.attrs]));
  const parts: ResolutionPart[] = [];
  for (const id of state.sectionOrder) {
    const pattern = copyOwner(state, id)?.pattern ?? state.sections[id]!.pattern;
    const list = pattern && liveListName(pattern.attrs);
    const base = pattern?.attrs.id ?? id;
    const last = parts.at(-1);
    const part = last && list !== null && last.list === list ? last : { id: "", bases: [], sections: [], list, settings: [], resolution: isResolutionSection(base) || pattern?.attrs.repeat === "resolutions" || attrs.get(id)?.rule?.field === SUBJECT_LINE_KEY };
    if (part !== last) parts.push(part);
    part.sections.push(id);
    if (part.bases.includes(base)) continue;
    part.bases.push(base);
    part.settings.push(pattern?.attrs ?? attrs.get(id));
    part.id = part.bases.join();
  }
  return parts;
}
