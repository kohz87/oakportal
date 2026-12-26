import { kindOfCategory } from "./kind-of-category";
import { sectionSettingsSchema, type SectionSettings } from "./section-settings-schema";

// The settings of a library section as they count, from what is stored (TemplatePartial.settings). Nothing stored means as before there were settings: on, and a
// template may switch it off; numbered "1." when it is a resolution; no new page and no repeat. What cannot be read counts as nothing, one setting at a time.
export function readSectionSettings(stored: unknown, category: string): SectionSettings {
  const { shape } = sectionSettingsSchema;
  const from: Record<string, unknown> = typeof stored === "object" && stored !== null ? { ...stored } : {};
  const isNumbered = kindOfCategory(category) === "resolution";
  const numbered = shape.numbered.safeParse(from.numbered).data ?? isNumbered;
  const repeat = shape.repeat.safeParse(from.repeat).data ?? null;
  return {
    use: shape.use.safeParse(from.use).data ?? "on",
    numbered,
    numberStop: numbered && (shape.numberStop.safeParse(from.numberStop).data ?? isNumbered),
    pageBreakBefore: shape.pageBreakBefore.safeParse(from.pageBreakBefore).data ?? false,
    repeat,
    posts: repeat === "officers" ? (shape.posts.safeParse(from.posts).data ?? null) : null,
  };
}
