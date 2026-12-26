import { Prisma } from "@/generated/prisma/client";
import { toInputJson } from "@/lib/db/to-input-json";
import { readSectionSettings } from "@/lib/templates/library/read-section-settings";
import { sectionSettingsToStore } from "@/lib/templates/library/section-settings-to-store";

// The settings column of a section, from settings given or read back: empty when they are the usual ones of its category.
export function storedSettingsJson(settings: unknown, category: string): Prisma.InputJsonValue | typeof Prisma.DbNull {
  const stored = sectionSettingsToStore(readSectionSettings(settings, category), category);
  return stored === null ? Prisma.DbNull : toInputJson(stored);
}
