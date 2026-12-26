import { blockText } from "@/lib/templates/block-text";
import { isAddedSection } from "@/lib/templates/sections/is-added-section";
import { isResolutionSection } from "@/lib/templates/resolutions/is-resolution-section";
import { chosenSections } from "./chosen-sections";
import type { LiveDocument } from "./live-document";

// The names of the resolutions that print and say nothing: their words were taken out, or never came. A resolution is a section with its heading and the sections of its clause after
// it (compose-resolutions.ts); a heading alone is no wording, also one written as a line of its own, and a field is. A numbered section somebody added to the document is one too.
export function wordlessResolutions(live: LiveDocument): string[] {
  const sections = chosenSections(live).filter(({ attrs }) => live.state.sections[attrs.id]?.on !== false && ((isResolutionSection(attrs.id) && !/^res\d*-(?:subject|end)$/.test(attrs.id)) || (isAddedSection(attrs.id) && attrs.numbered)));
  return sections.flatMap((section) => {
    if (sections.some(({ attrs }) => attrs.id !== section.attrs.id && section.attrs.id.startsWith(attrs.id + "-"))) return [];
    const parts = sections.filter(({ attrs }) => attrs.id === section.attrs.id || attrs.id.startsWith(section.attrs.id + "-"));
    const says = parts.some(({ content }) => (content ?? []).some((block) => block.type !== "heading" && !["", section.attrs.title.trim().toLowerCase()].includes(blockText(block).trim().toLowerCase())));
    return says ? [] : [section.attrs.title || "Without a heading"];
  });
}
