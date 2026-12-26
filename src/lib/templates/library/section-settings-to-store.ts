import { readSectionSettings } from "./read-section-settings";
import type { SectionSettings, StoredSectionSettings } from "./section-settings-schema";

// What is stored of a section's settings: only what differs from what its category starts with, and null when nothing does, so a section nobody set stays as it was.
export function sectionSettingsToStore(settings: Partial<SectionSettings>, category: string): StoredSectionSettings | null {
  const usual = readSectionSettings(null, category);
  const full = readSectionSettings({ ...usual, ...settings }, category);
  const kept = Object.entries(full).filter(([name, value]) => value !== usual[name as keyof SectionSettings]);
  return kept.length > 0 ? Object.fromEntries(kept) : null;
}
