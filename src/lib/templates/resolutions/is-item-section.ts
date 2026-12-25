import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { isResolutionSection } from "./is-resolution-section";

// Whether a section is switched by the list of resolutions, so that it needs no switch of its own: the place for them, a resolution's own section, by the ids of the resolutions, and what
// always prints with one. An optional part of a standard clause, or a rule of the template, is still somebody's to switch.
export function isItemSection({ id, use, rule, repeat }: Pick<SectionAttrs, "id" | "use" | "rule" | "repeat">, items: readonly string[]): boolean {
  if (repeat === "resolutions") return true;
  return isResolutionSection(id) && (use === "required" || (rule === null && items.includes(id.replace(/^res\d*-/, ""))));
}
