import { sectionAttrsSchema, type SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";

// The settings of a pasted section, or false when they are not valid: its text then arrives without the section.
export function readSectionAttrs(text: string | null): SectionAttrs | false {
  try {
    const parsed = sectionAttrsSchema.safeParse(JSON.parse(text ?? ""));
    return parsed.success && parsed.data;
  } catch {
    return false;
  }
}
