import type { LiveDocument } from "../live-document";
import { textSectionAttrs } from "../text-section-attrs";
import { arrangeLive } from "./arrange-live";
import { sectionGroups } from "./section-groups";

// Moves a section to another place in the list of the document, from 0. The same document when it stands there already.
export function moveLiveSection(live: LiveDocument, id: string, index: number): LiveDocument {
  const groups = sectionGroups(live.state, textSectionAttrs(live.doc));
  const from = groups.findIndex(([first]) => first === id);
  if (from < 0 || from === index || index < 0 || index >= groups.length) return live;
  return arrangeLive(live, groups.toSpliced(from, 1).toSpliced(index, 0, groups[from]!).flat());
}
