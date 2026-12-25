import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { listSections } from "@/lib/templates/sections/list-sections";

// Whether a template has a place for numbered resolutions: a section that repeats for them.
export function hasResolutionSlot(contentJson: unknown): boolean {
  return isTiptapNode(contentJson) && listSections(contentJson).some(({ attrs }) => attrs.repeat === "resolutions");
}
