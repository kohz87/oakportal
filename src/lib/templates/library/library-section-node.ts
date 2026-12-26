import { clauseLine } from "@/lib/templates/clause-line";
import { OAK_SECTION } from "@/lib/templates/sections/oak-section-name";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { SectionSettings } from "./section-settings-schema";

export type LibrarySectionSource = {
  // The reference name, which the link line holds.
  name: string;
  label: string;
  // The heading kept beside the wording of an imported resolution, which would otherwise not be printed.
  heading: string | null;
  settings: SectionSettings;
};

// A library section as a template takes it: its start settings and a link to its wording, so that a publish in the library reaches the template.
export function librarySectionNode({ name, label, heading, settings }: LibrarySectionSource, id: string): SectionNode {
  const { numberStop, posts, ...rest } = settings;
  return {
    type: OAK_SECTION,
    attrs: { id, title: label.slice(0, 200), rule: null, ...rest, ...(numberStop ? { numberStop } : {}), ...(posts ? { posts } : {}) },
    content: [...(heading ? [{ type: "paragraph", content: [{ type: "text", text: heading }] }] : []), clauseLine(name)],
  };
}
