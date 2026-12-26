import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { readSectionSettings } from "@/lib/templates/library/read-section-settings";
import type { SectionValues } from "./section-values";

type Stored = { name: string; displayName: string | null; description: string | null; category: string; header: string | null; settings: unknown; contentJson: unknown };

// The values the page of a section opens with: the draft's when there is one, with the published heading and settings where the draft does not change them.
export function sectionValuesOf(published: Stored, draft: Stored | null): SectionValues {
  const { name, displayName, description, category, contentJson } = draft ?? published;
  return {
    name,
    label: displayName ?? name,
    category,
    description: description ?? "",
    header: draft?.header ?? published.header,
    settings: readSectionSettings(draft?.settings ?? published.settings, category),
    contentJson: isTiptapNode(contentJson) ? JSON.stringify(contentJson) : "",
  };
}
