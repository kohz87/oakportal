import { countNoun } from "@/lib/labels/count-noun";

// Which templates and services a change to a section reaches, in one sentence.
export function sectionReachText(templates: number, services: readonly string[]): string {
  const used = [...(templates > 0 ? [countNoun(templates, "template")] : []), ...(services.length > 0 ? [countNoun(services.length, "service") + " (" + services.join(", ") + ")"] : [])];
  return used.length === 0 ? "No template or service uses it yet." : "Used by " + used.join(" and ") + ".";
}
