import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { LiveDocument } from "./live-document";
import type { LivePerson } from "./live-state-schema";
import { liveSectionNodes } from "./live-section-nodes";
import { liveListName } from "./people/live-list-name";
import { makePersonCopy } from "./people/make-person-copy";
import { sameJson } from "./same-json";

// copy: the text of one entry. person: its heading and wording. edited: somebody wrote in it, or typed one of the two. id: of the section that the resolution made of it has
// (compose-resolutions.ts, resolutions-from-text.ts).
export type TypedResolutionCopy = { copy: SectionNode; pattern: SectionNode; person: LivePerson; edited: boolean; id: string };

// The entries a document has where its template keeps its place for resolutions: the typed ones of a draft from before the list, or the blank one that stands there while there is
// no resolution.
export function typedResolutionCopies(live: LiveDocument): TypedResolutionCopy[] {
  const nodes = liveSectionNodes(live);
  return nodes
    .filter(({ attrs }) => attrs.repeat === "resolutions")
    .flatMap((pattern, at) =>
      (live.state.people[liveListName(pattern.attrs)!] ?? []).flatMap((person): TypedResolutionCopy[] => {
        const plain = makePersonCopy(pattern, person);
        const copy = plain && nodes.find((node) => node.attrs.id === plain.attrs.id);
        if (!copy) return [];
        const edited = !sameJson(copy, plain) || Object.values(person.fields).some((field) => field.source === "person");
        return [{ copy, pattern, person, edited, id: "res" + (at === 0 ? "" : at + 1) + "-typed-" + person.key }];
      }),
    );
}
