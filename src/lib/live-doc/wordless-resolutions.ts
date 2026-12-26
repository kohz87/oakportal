import { blockText } from "@/lib/templates/block-text";
import { isResolutionSection } from "@/lib/templates/resolutions/is-resolution-section";
import { chosenSections } from "./chosen-sections";
import type { LiveDocument } from "./live-document";

// The names of the resolutions that print and say nothing: their words were taken out, or never came. A resolution is a section with its heading and the sections of its clause after
// it (compose-resolutions.ts); a heading alone is no wording, and a field is.
export function wordlessResolutions(live: LiveDocument): string[] {
  const sections = chosenSections(live).filter(({ attrs }) => live.state.sections[attrs.id]?.on !== false && isResolutionSection(attrs.id) && !/^res\d*-(?:subject|end)$/.test(attrs.id));
  return sections.flatMap((section) => {
    if (sections.some(({ attrs }) => attrs.id !== section.attrs.id && section.attrs.id.startsWith(attrs.id + "-"))) return [];
    const parts = sections.filter(({ attrs }) => attrs.id === section.attrs.id || attrs.id.startsWith(section.attrs.id + "-"));
    const says = parts.some(({ content }) => (content ?? []).some((block) => block.type !== "heading" && blockText(block).trim() !== ""));
    return says ? [] : [section.attrs.title || "Without a heading"];
  });
}
