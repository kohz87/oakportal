import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { listSections } from "@/lib/templates/sections/list-sections";
import { SUBJECT_LINE_KEY } from "./subject-line-key";

// Whether a template has a line for the subject of its resolutions. A Word template takes it as the first line of their text.
export function takesSubject(contentJson: unknown): boolean {
  return isOakDocTemplate(contentJson) || (isTiptapNode(contentJson) && listSections(contentJson).some(({ attrs }) => attrs.rule?.field === SUBJECT_LINE_KEY));
}
