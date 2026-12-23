import type { MovedSection } from "@/lib/live-doc/apply-live-rules";
import { sectionLabel } from "@/lib/templates/sections/section-label";

// Which sections a changed value switched: "“Nominee director” is now on, by its rule."
export function movedSectionsText(moved: readonly MovedSection[]): string {
  return moved.map(({ title, on }) => "“" + sectionLabel(title) + "” is now " + (on ? "on" : "off")).join(", ") + (moved.length > 1 ? ", by their rules." : ", by its rule.");
}
