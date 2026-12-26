import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { nameLooseText } from "@/lib/templates/sections/name-loose-text";
import { SUBJECT_LINE_KEY } from "./subject-line-key";

// The section right above the place a template keeps for resolutions, past a line for their subject, by its id: their headline. Undefined when it has no such place, or nothing above it.
export function resolutionsUnder(contentJson: unknown): string | undefined {
  if (!isTiptapNode(contentJson)) return undefined;
  const parts = nameLooseText(contentJson).filter(({ attrs }) => attrs.rule?.field !== SUBJECT_LINE_KEY);
  return parts[parts.findIndex(({ attrs }) => attrs.repeat === "resolutions") - 1]?.attrs.id;
}
