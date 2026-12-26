import { sectionLabel } from "@/lib/templates/sections/section-label";
import { chosenSections } from "../chosen-sections";
import type { LiveDocument } from "../live-document";

// What a document with a heading for its resolutions and none of them on still needs, in words; null when it needs nothing. The heading is the section that stands right above the first numbered one, when
// it can be switched off too.
export function noResolutionNeed(live: LiveDocument): string | null {
  const nodes = chosenSections(live);
  const first = nodes.findIndex(({ attrs }) => attrs.numbered);
  const heading = nodes[first - 1];
  const isOn = (id: string) => live.state.sections[id]!.on;
  if (!heading || !isOn(heading.attrs.id) || live.state.sections[heading.attrs.id]!.by === "required" || nodes.some(({ attrs }) => attrs.numbered && isOn(attrs.id))) return null;
  return "Switch on a resolution, or switch off “" + sectionLabel(heading.attrs.title) + "”.";
}
