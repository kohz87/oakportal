import { isResolutionSection } from "@/lib/templates/resolutions/is-resolution-section";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { chosenSections } from "../chosen-sections";
import type { LiveDocument } from "../live-document";
import { leadsToResolutions } from "./leads-to-resolutions";
import { opensWithGreeting } from "./opens-with-greeting";

// What a document with a headline for its resolutions and none of them on still needs, in words; null when it needs nothing. The headline is the section above the place its template keeps for
// resolutions (resolutionsUnder), whatever stands there now. A document that knows of no such place has one when a section leads into resolutions right above a numbered one. A greeting is never a headline.
export function noResolutionNeed(live: LiveDocument): string | null {
  const { sections, resolutionsUnder } = live.state;
  const nodes = chosenSections(live);
  const isOne = ({ attrs }: SectionNode) => attrs.numbered || attrs.repeat === "resolutions" || (isResolutionSection(attrs.id) && !/^res\d*-(subject|end)$/.test(attrs.id));
  const all = nodes.filter(isOne);
  if (all.some(({ attrs }) => sections[attrs.id]!.on)) return null;
  const headline = nodes.find((node, at) => (resolutionsUnder === undefined ? nodes[at + 1] !== undefined && isOne(nodes[at + 1]!) && leadsToResolutions(node) : node.attrs.id === resolutionsUnder && !opensWithGreeting(node)));
  if (!headline || !sections[headline.attrs.id]!.on) return null;
  const first = all.length > 0 ? "Switch on a resolution" : "Add a resolution";
  return sections[headline.attrs.id]!.by === "required" ? first + "." : first + ", or switch off “" + sectionLabel(headline.attrs.title) + "”.";
}
