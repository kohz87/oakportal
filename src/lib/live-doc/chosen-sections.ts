import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { LiveDocument } from "./live-document";
import { liveSectionNodes } from "./live-section-nodes";
import { copyOwner } from "./people/copy-owner";

// The sections a person or a rule switches, in order. A repeated section is one of them; each person's copy of it is on or off with it.
export function chosenSections(live: LiveDocument): SectionNode[] {
  return liveSectionNodes(live).filter((node) => copyOwner(live.state, node.attrs.id) === null);
}
